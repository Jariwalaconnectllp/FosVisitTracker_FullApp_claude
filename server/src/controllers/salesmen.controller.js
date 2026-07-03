const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

// ─── SALESMAN ────────────────────────────────────────────────
const getSalesmen = async (req, res) => {
  let where = { role: 'SALESMAN' };
  if (req.user.role === 'BM') where.bmId = req.user.id;
  else if (req.user.role === 'BH') {
    const bms = await prisma.user.findMany({ where: { bhId: req.user.id }, select: { id: true } });
    where.bmId = { in: bms.map(b => b.id) };
  }
  const salesmen = await prisma.user.findMany({
    where,
    select: { id: true, name: true, email: true, phone: true, region: true, isActive: true, createdAt: true, bm: { select: { name: true } } },
    orderBy: { name: 'asc' },
  });
  res.json(salesmen);
};

const getSalesman = async (req, res) => {
  const sm = await prisma.user.findUnique({
    where: { id: req.params.id },
    select: { id: true, name: true, email: true, phone: true, region: true, isActive: true, bm: { select: { name: true } } },
  });
  if (!sm) return res.status(404).json({ message: 'Salesman not found' });
  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();
  const [target, visitsDone, totalVisits] = await Promise.all([
    prisma.visitTarget.findUnique({ where: { salesmanId_targetMonth_targetYear: { salesmanId: sm.id, targetMonth: month, targetYear: year } } }),
    prisma.visit.count({ where: { visitorId: sm.id, month, year, status: 'COMPLETED' } }),
    prisma.visit.count({ where: { visitorId: sm.id } }),
  ]);
  res.json({ ...sm, currentTarget: target?.targetCount || 0, visitsDone, totalVisits });
};

const createSalesman = async (req, res) => {
  try {
    const { name, email, phone, region, password } = req.body;
    const bmId = req.user.role === 'BM' ? req.user.id : req.body.bmId;
    const hashed = await bcrypt.hash(password || 'Sales@1234', 10);
    const user = await prisma.user.create({
      data: { name, email: email.toLowerCase().trim(), password: hashed, phone, region, role: 'SALESMAN', bmId },
    });
    const { password: _, ...out } = user;
    res.status(201).json(out);
  } catch (err) {
    if (err.code === 'P2002') return res.status(400).json({ message: 'Email already exists' });
    res.status(500).json({ message: err.message });
  }
};

const updateSalesman = async (req, res) => {
  const { password, ...rest } = req.body;
  const data = { ...rest };
  if (password) data.password = await bcrypt.hash(password, 10);
  const user = await prisma.user.update({ where: { id: req.params.id }, data, select: { id: true, name: true, email: true, phone: true, region: true, isActive: true } });
  res.json(user);
};

const toggleSalesman = async (req, res) => {
  const sm = await prisma.user.findUnique({ where: { id: req.params.id } });
  const updated = await prisma.user.update({ where: { id: req.params.id }, data: { isActive: !sm.isActive } });
  const { password: _, ...out } = updated;
  res.json(out);
};

// ─── BM ──────────────────────────────────────────────────────
const getBMs = async (req, res) => {
  let where = { role: 'BM' };
  if (req.user.role === 'BH') where.bhId = req.user.id;

  const bms = await prisma.user.findMany({
    where,
    select: { id: true, name: true, email: true, phone: true, region: true, isActive: true, createdAt: true, bh: { select: { name: true } } },
    orderBy: { name: 'asc' },
  });
  const withStats = await Promise.all(bms.map(async (bm) => {
    const [teamSize, totalVisits] = await Promise.all([
      prisma.user.count({ where: { bmId: bm.id, isActive: true } }),
      prisma.visit.count({ where: { visitorId: bm.id } }),
    ]);
    return { ...bm, teamSize, totalVisits };
  }));
  res.json(withStats);
};

const getBM = async (req, res) => {
  const bm = await prisma.user.findUnique({
    where: { id: req.params.id },
    select: { id: true, name: true, email: true, phone: true, region: true, isActive: true, createdAt: true, bh: { select: { name: true } } },
  });
  if (!bm) return res.status(404).json({ message: 'BM not found' });
  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();
  const [teamSize, teamMembers, visitsThisMonth, totalVisits] = await Promise.all([
    prisma.user.count({ where: { bmId: bm.id } }),
    prisma.user.findMany({ where: { bmId: bm.id }, select: { id: true, name: true, email: true, phone: true, isActive: true } }),
    prisma.visit.count({ where: { visitorId: bm.id, month, year } }),
    prisma.visit.count({ where: { visitorId: bm.id } }),
  ]);
  res.json({ ...bm, teamSize, teamMembers, visitsThisMonth, totalVisits });
};

const updateBM = async (req, res) => {
  try {
    const { password, ...rest } = req.body;
    const data = { ...rest };
    if (password) data.password = await bcrypt.hash(password, 10);
    const user = await prisma.user.update({ where: { id: req.params.id }, data, select: { id: true, name: true, email: true, phone: true, region: true, isActive: true } });
    res.json(user);
  } catch (err) {
    if (err.code === 'P2002') return res.status(400).json({ message: 'Email already exists' });
    res.status(500).json({ message: err.message });
  }
};

const toggleBM = async (req, res) => {
  const bm = await prisma.user.findUnique({ where: { id: req.params.id } });
  const updated = await prisma.user.update({ where: { id: req.params.id }, data: { isActive: !bm.isActive } });
  const { password: _, ...out } = updated;
  res.json(out);
};

const createBM = async (req, res) => {
  try {
    const { name, email, phone, region, password, bhId } = req.body;
    if (!name || !email) return res.status(400).json({ message: 'Name and email are required' });
    const hashed = await bcrypt.hash(password || 'BM@1234', 10);
    const user = await prisma.user.create({
      data: { name, email: email.toLowerCase().trim(), password: hashed, phone, region, role: 'BM', bhId: bhId || null },
    });
    const { password: _, ...out } = user;
    res.status(201).json(out);
  } catch (err) {
    if (err.code === 'P2002') return res.status(400).json({ message: 'Email already exists' });
    res.status(500).json({ message: err.message });
  }
};

// ─── BUSINESS HEAD ───────────────────────────────────────────
const getBHs = async (req, res) => {
  const bhs = await prisma.user.findMany({
    where: { role: 'BH' },
    select: { id: true, name: true, email: true, phone: true, region: true, isActive: true, createdAt: true },
    orderBy: { name: 'asc' },
  });
  const withStats = await Promise.all(bhs.map(async (bh) => {
    const bmCount = await prisma.user.count({ where: { bhId: bh.id } });
    const bms = await prisma.user.findMany({ where: { bhId: bh.id }, select: { id: true } });
    const bmIds = bms.map(b => b.id);
    const salesmanCount = await prisma.user.count({ where: { bmId: { in: bmIds } } });
    return { ...bh, bmCount, salesmanCount };
  }));
  res.json(withStats);
};

const getBH = async (req, res) => {
  const bh = await prisma.user.findUnique({
    where: { id: req.params.id },
    select: { id: true, name: true, email: true, phone: true, region: true, isActive: true, createdAt: true },
  });
  if (!bh) return res.status(404).json({ message: 'Business Head not found' });

  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();

  // Get all BMs under this BH
  const bms = await prisma.user.findMany({
    where: { bhId: bh.id },
    select: { id: true, name: true, email: true, phone: true, region: true, isActive: true },
  });
  const bmIds = bms.map(b => b.id);

  // For each BM get their team stats
  const bmsWithStats = await Promise.all(bms.map(async (bm) => {
    const salesmen = await prisma.user.findMany({ where: { bmId: bm.id }, select: { id: true, name: true, email: true, isActive: true } });
    const salesmanIds = salesmen.map(s => s.id);
    const [targets, doneCounts] = await Promise.all([
      prisma.visitTarget.findMany({ where: { salesmanId: { in: salesmanIds }, targetMonth: month, targetYear: year } }),
      prisma.visit.groupBy({ by: ['visitorId'], where: { visitorId: { in: salesmanIds }, month, year, status: 'COMPLETED' }, _count: { id: true } }),
    ]);
    const targetMap = {};
    targets.forEach(t => { targetMap[t.salesmanId] = t.targetCount; });
    const doneMap = {};
    doneCounts.forEach(d => { doneMap[d.visitorId] = d._count.id; });

    const salesmenWithStats = salesmen.map(sm => ({
      ...sm,
      target: targetMap[sm.id] || 0,
      visitsDone: doneMap[sm.id] || 0,
      pct: targetMap[sm.id] > 0 ? Math.round(((doneMap[sm.id] || 0) / targetMap[sm.id]) * 100) : 0,
    }));

    const bmVisits = await prisma.visit.count({ where: { visitorId: bm.id, month, year } });
    const totalTarget = salesmenWithStats.reduce((s, sm) => s + sm.target, 0);
    const totalDone = salesmenWithStats.reduce((s, sm) => s + sm.visitsDone, 0);

    return { ...bm, salesmen: salesmenWithStats, bmVisits, totalTarget, totalDone, teamPct: totalTarget > 0 ? Math.round((totalDone / totalTarget) * 100) : 0 };
  }));

  res.json({ ...bh, bms: bmsWithStats, totalBMs: bms.length, totalSalesmen: bmsWithStats.reduce((s, b) => s + b.salesmen.length, 0) });
};

const createBH = async (req, res) => {
  try {
    const { name, email, phone, region, password } = req.body;
    if (!name || !email) return res.status(400).json({ message: 'Name and email are required' });
    const hashed = await bcrypt.hash(password || 'BH@1234', 10);
    const user = await prisma.user.create({
      data: { name, email: email.toLowerCase().trim(), password: hashed, phone, region, role: 'BH' },
    });
    const { password: _, ...out } = user;
    res.status(201).json(out);
  } catch (err) {
    if (err.code === 'P2002') return res.status(400).json({ message: 'Email already exists' });
    res.status(500).json({ message: err.message });
  }
};

const updateBH = async (req, res) => {
  try {
    const { password, ...rest } = req.body;
    const data = { ...rest };
    if (password) data.password = await bcrypt.hash(password, 10);
    const user = await prisma.user.update({ where: { id: req.params.id }, data, select: { id: true, name: true, email: true, phone: true, region: true, isActive: true } });
    res.json(user);
  } catch (err) {
    if (err.code === 'P2002') return res.status(400).json({ message: 'Email already exists' });
    res.status(500).json({ message: err.message });
  }
};

const toggleBH = async (req, res) => {
  const bh = await prisma.user.findUnique({ where: { id: req.params.id } });
  const updated = await prisma.user.update({ where: { id: req.params.id }, data: { isActive: !bh.isActive } });
  const { password: _, ...out } = updated;
  res.json(out);
};

// BH Dashboard stats
const getBHDashboard = async (req, res) => {
  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();
  const bhId = req.user.id;

  const bms = await prisma.user.findMany({ where: { bhId }, select: { id: true, name: true, email: true, region: true } });
  const bmIds = bms.map(b => b.id);

  const allSalesmen = await prisma.user.findMany({ where: { bmId: { in: bmIds } }, select: { id: true, name: true, bmId: true } });
  const salesmanIds = allSalesmen.map(s => s.id);

  const [allTargets, allDone, totalDealers] = await Promise.all([
    prisma.visitTarget.aggregate({ where: { salesmanId: { in: salesmanIds }, targetMonth: month, targetYear: year }, _sum: { targetCount: true } }),
    prisma.visit.count({ where: { visitorId: { in: salesmanIds }, month, year, status: 'COMPLETED' } }),
    prisma.dealer.count({ where: { isActive: true } }),
  ]);

  // Per BM breakdown
  const bmBreakdown = await Promise.all(bms.map(async (bm) => {
    const myTeam = allSalesmen.filter(s => s.bmId === bm.id).map(s => s.id);
    const [target, done, bmVisits] = await Promise.all([
      prisma.visitTarget.aggregate({ where: { salesmanId: { in: myTeam }, targetMonth: month, targetYear: year }, _sum: { targetCount: true } }),
      prisma.visit.count({ where: { visitorId: { in: myTeam }, month, year, status: 'COMPLETED' } }),
      prisma.visit.count({ where: { visitorId: bm.id, month, year } }),
    ]);
    return {
      ...bm,
      teamSize: myTeam.length,
      totalTarget: target._sum.targetCount || 0,
      totalDone: done,
      bmVisits,
      pct: target._sum.targetCount > 0 ? Math.round((done / target._sum.targetCount) * 100) : 0,
    };
  }));

  res.json({
    totalBMs: bms.length,
    totalSalesmen: allSalesmen.length,
    totalTarget: allTargets._sum.targetCount || 0,
    totalDone: allDone,
    totalDealers,
    overallPct: allTargets._sum.targetCount > 0 ? Math.round((allDone / allTargets._sum.targetCount) * 100) : 0,
    bmBreakdown,
  });
};

module.exports = {
  getSalesmen, getSalesman, createSalesman, updateSalesman, toggleSalesman,
  getBMs, getBM, updateBM, toggleBM, createBM,
  getBHs, getBH, createBH, updateBH, toggleBH, getBHDashboard,
};
