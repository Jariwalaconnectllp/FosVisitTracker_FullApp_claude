const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const logVisit = async (req, res) => {
  try {
    const { dealerId, visitDate, visitTime, remarks, purpose, status, outcome, nextAction, checkInLat, checkInLng } = req.body;
    const photoUrl = req.file ? req.file.path : null;
    const date = new Date(visitDate);
    const month = date.getMonth() + 1;
    const year = date.getFullYear();

    const visit = await prisma.visit.create({
      data: {
        visitorId: req.user.id,
        visitorRole: req.user.role === 'BM' ? 'BM' : 'SALESMAN',
        dealerId, visitDate: date, visitTime, remarks,
        purpose: purpose || 'OTHER', status: status || 'COMPLETED',
        outcome, nextAction,
        checkInLat: checkInLat ? parseFloat(checkInLat) : null,
        checkInLng: checkInLng ? parseFloat(checkInLng) : null,
        photoUrl, month, year,
      },
      include: { dealer: true, visitor: { select: { id: true, name: true, role: true } } },
    });

    if (req.user.role === 'SALESMAN') {
      const target = await prisma.visitTarget.findUnique({
        where: { salesmanId_targetMonth_targetYear: { salesmanId: req.user.id, targetMonth: month, targetYear: year } },
      });
      if (target) {
        const done = await prisma.visit.count({ where: { visitorId: req.user.id, month, year, status: 'COMPLETED' } });
        if (done >= target.targetCount) {
          await prisma.notification.create({
            data: { userId: req.user.id, title: '🎉 Target Achieved!', message: `Congratulations! You achieved your monthly target of ${target.targetCount} visits.`, type: 'TARGET_ACHIEVED' },
          });
        }
      }
    }
    res.status(201).json({ message: 'Visit logged successfully', visit });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
};

const getVisits = async (req, res) => {
  try {
    const { month, year, dealerId, purpose, status, page = 1, limit = 20 } = req.query;
    const where = {};

    if (req.user.role === 'SALESMAN') {
      where.visitorId = req.user.id;
    } else if (req.user.role === 'BM') {
      const team = await prisma.user.findMany({ where: { bmId: req.user.id }, select: { id: true } });
      where.visitorId = { in: [req.user.id, ...team.map(t => t.id)] };
    } else if (req.user.role === 'BH') {
      const bms = await prisma.user.findMany({ where: { bhId: req.user.id }, select: { id: true } });
      const bmIds = bms.map(b => b.id);
      const salesmen = await prisma.user.findMany({ where: { bmId: { in: bmIds } }, select: { id: true } });
      where.visitorId = { in: [...bmIds, ...salesmen.map(s => s.id)] };
    }

    if (month) where.month = parseInt(month);
    if (year) where.year = parseInt(year);
    if (dealerId) where.dealerId = dealerId;
    if (purpose) where.purpose = purpose;
    if (status) where.status = status;

    const [visits, total] = await Promise.all([
      prisma.visit.findMany({
        where,
        include: { dealer: true, visitor: { select: { id: true, name: true, role: true } } },
        orderBy: { visitDate: 'desc' },
        skip: (parseInt(page) - 1) * parseInt(limit),
        take: parseInt(limit),
      }),
      prisma.visit.count({ where }),
    ]);

    res.json({ visits, total, page: parseInt(page), pages: Math.ceil(total / parseInt(limit)) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const getVisit = async (req, res) => {
  const visit = await prisma.visit.findUnique({
    where: { id: req.params.id },
    include: { dealer: true, visitor: { select: { id: true, name: true, role: true, phone: true } } },
  });
  if (!visit) return res.status(404).json({ message: 'Visit not found' });
  res.json(visit);
};

const updateVisit = async (req, res) => {
  try {
    const visit = await prisma.visit.findUnique({ where: { id: req.params.id } });
    if (!visit) return res.status(404).json({ message: 'Visit not found' });
    const isOwner = visit.visitorId === req.user.id;
    const isManager = ['BM', 'BH', 'ADMIN'].includes(req.user.role);
    const within24h = (new Date() - new Date(visit.createdAt)) < 24 * 60 * 60 * 1000;
    if (!isManager && (!isOwner || !within24h)) return res.status(403).json({ message: 'Cannot edit this visit' });
    const editHistory = visit.editHistory ? [...(Array.isArray(visit.editHistory) ? visit.editHistory : [visit.editHistory])] : [];
    editHistory.push({ editedBy: req.user.id, editedByName: req.user.name, editedAt: new Date(), fields: Object.keys(req.body) });
    const updated = await prisma.visit.update({ where: { id: req.params.id }, data: { ...req.body, editHistory }, include: { dealer: true } });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const deleteVisit = async (req, res) => {
  const visit = await prisma.visit.findUnique({ where: { id: req.params.id } });
  if (!visit) return res.status(404).json({ message: 'Visit not found' });
  const isManager = ['BM', 'BH', 'ADMIN'].includes(req.user.role);
  const within24h = (new Date() - new Date(visit.createdAt)) < 24 * 60 * 60 * 1000;
  if (!isManager && !within24h) return res.status(403).json({ message: 'Cannot delete this visit' });
  await prisma.visit.delete({ where: { id: req.params.id } });
  res.json({ message: 'Visit deleted' });
};

const getDashboardStats = async (req, res) => {
  try {
    const now = new Date();
    const month = now.getMonth() + 1;
    const year = now.getFullYear();
    const userId = req.user.id;

    if (req.user.role === 'SALESMAN') {
      const [target, visitsDone, visitsThisWeek, recentVisits, plannedVisits] = await Promise.all([
        prisma.visitTarget.findUnique({ where: { salesmanId_targetMonth_targetYear: { salesmanId: userId, targetMonth: month, targetYear: year } } }),
        prisma.visit.count({ where: { visitorId: userId, month, year, status: 'COMPLETED' } }),
        prisma.visit.count({ where: { visitorId: userId, visitDate: { gte: new Date(Date.now() - 7 * 86400000) }, status: 'COMPLETED' } }),
        prisma.visit.findMany({ where: { visitorId: userId }, include: { dealer: true }, orderBy: { visitDate: 'desc' }, take: 10 }),
        prisma.visit.findMany({ where: { visitorId: userId, status: 'PLANNED' }, include: { dealer: true }, orderBy: { visitDate: 'asc' }, take: 5 }),
      ]);
      const topDealers = await prisma.visit.groupBy({ by: ['dealerId'], where: { visitorId: userId, month, year }, _count: { id: true }, orderBy: { _count: { id: 'desc' } }, take: 5 });
      const dealerInfo = await prisma.dealer.findMany({ where: { id: { in: topDealers.map(d => d.dealerId) } } });
      const topDealersWithInfo = topDealers.map(td => ({ ...td, dealer: dealerInfo.find(d => d.id === td.dealerId) }));
      res.json({ target, visitsDone, visitsThisWeek, recentVisits, plannedVisits, topDealers: topDealersWithInfo });

    } else if (req.user.role === 'BM') {
      const team = await prisma.user.findMany({ where: { bmId: userId }, select: { id: true, name: true } });
      const teamIds = team.map(t => t.id);
      const [totalTarget, totalVisits, bmVisits, allTargets, allVisitCounts, allLastVisits] = await Promise.all([
        prisma.visitTarget.aggregate({ where: { salesmanId: { in: teamIds }, targetMonth: month, targetYear: year }, _sum: { targetCount: true } }),
        prisma.visit.count({ where: { visitorId: { in: teamIds }, month, year, status: 'COMPLETED' } }),
        prisma.visit.count({ where: { visitorId: userId, month, year, status: 'COMPLETED' } }),
        prisma.visitTarget.findMany({ where: { salesmanId: { in: teamIds }, targetMonth: month, targetYear: year } }),
        prisma.visit.groupBy({ by: ['visitorId'], where: { visitorId: { in: teamIds }, month, year, status: 'COMPLETED' }, _count: { id: true } }),
        prisma.visit.groupBy({ by: ['visitorId'], where: { visitorId: { in: teamIds } }, _max: { visitDate: true } }),
      ]);
      const targetMap = {}; allTargets.forEach(t => { targetMap[t.salesmanId] = t.targetCount; });
      const visitCountMap = {}; allVisitCounts.forEach(v => { visitCountMap[v.visitorId] = v._count.id; });
      const lastVisitMap = {}; allLastVisits.forEach(v => { lastVisitMap[v.visitorId] = v._max.visitDate; });
      const salesmanPerformance = team.map(sm => ({ ...sm, target: targetMap[sm.id] || 0, visitsDone: visitCountMap[sm.id] || 0, lastVisit: lastVisitMap[sm.id] }));
      const dealerVisitCounts = await prisma.visit.groupBy({ by: ['dealerId'], where: { visitorId: { in: teamIds }, month, year }, _count: { id: true } });
      const allDealers = await prisma.dealer.count({ where: { isActive: true } });
      res.json({ totalTarget: totalTarget._sum.targetCount || 0, totalVisits, bmVisits, salesmanPerformance, team: team.length, dealerCoverage: dealerVisitCounts, totalDealers: allDealers });

    } else if (req.user.role === 'BH') {
      // BH sees aggregate of all their BMs
      const bms = await prisma.user.findMany({ where: { bhId: userId }, select: { id: true } });
      const bmIds = bms.map(b => b.id);
      const salesmen = await prisma.user.findMany({ where: { bmId: { in: bmIds } }, select: { id: true } });
      const salesmanIds = salesmen.map(s => s.id);
      const [totalTarget, totalDone, totalDealers] = await Promise.all([
        prisma.visitTarget.aggregate({ where: { salesmanId: { in: salesmanIds }, targetMonth: month, targetYear: year }, _sum: { targetCount: true } }),
        prisma.visit.count({ where: { visitorId: { in: salesmanIds }, month, year, status: 'COMPLETED' } }),
        prisma.dealer.count({ where: { isActive: true } }),
      ]);
      res.json({ totalBMs: bms.length, totalSalesmen: salesmen.length, totalTarget: totalTarget._sum.targetCount || 0, totalDone, totalDealers });

    } else {
      // ADMIN
      const [totalUsers, totalVisits, totalDealers] = await Promise.all([
        prisma.user.count({ where: { role: 'SALESMAN' } }),
        prisma.visit.count({ where: { month, year } }),
        prisma.dealer.count(),
      ]);
      res.json({ totalUsers, totalVisits, totalDealers });
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
};

module.exports = { logVisit, getVisits, getVisit, updateVisit, deleteVisit, getDashboardStats };
