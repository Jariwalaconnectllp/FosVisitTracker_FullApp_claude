const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const getDealers = async (req, res) => {
  const { search, category, city, region, page = 1, limit = 20 } = req.query;
  const where = { isActive: true };
  if (search) where.OR = [
    { name: { contains: search, mode: 'insensitive' } },
    { shopName: { contains: search, mode: 'insensitive' } },
    { dealerCode: { contains: search, mode: 'insensitive' } },
  ];
  if (category) where.category = category;
  if (city) where.city = { contains: city, mode: 'insensitive' };
  if (region) where.region = { contains: region, mode: 'insensitive' };

  // SALESMAN: see all dealers (they may serve any dealer for any BM)
  // BM: see dealers assigned to them by dealer code
  // BH: see dealers in their BMs' territory
  if (req.user.role === 'BM') {
    const assignments = await prisma.dealerAssignment.findMany({
      where: { bmId: req.user.id },
      select: { dealerId: true },
      distinct: ['dealerId'],
    });
    where.id = { in: assignments.map(a => a.dealerId) };
  } else if (req.user.role === 'BH') {
    const bms = await prisma.user.findMany({ where: { bhId: req.user.id }, select: { id: true } });
    const bmIds = bms.map(b => b.id);
    const assignments = await prisma.dealerAssignment.findMany({
      where: { bmId: { in: bmIds } },
      select: { dealerId: true },
      distinct: ['dealerId'],
    });
    where.id = { in: assignments.map(a => a.dealerId) };
  }

  const [dealers, total] = await Promise.all([
    prisma.dealer.findMany({ where, orderBy: { name: 'asc' }, skip: (parseInt(page) - 1) * parseInt(limit), take: parseInt(limit) }),
    prisma.dealer.count({ where }),
  ]);

  // Batch last visit dates
  const dealerIds = dealers.map(d => d.id);
  const now = new Date();
  let lastVisitMap = {};
  if (dealerIds.length > 0) {
    const lastVisits = await prisma.visit.groupBy({
      by: ['dealerId'],
      where: { dealerId: { in: dealerIds }, status: 'COMPLETED' },
      _max: { visitDate: true },
    });
    lastVisits.forEach(lv => { lastVisitMap[lv.dealerId] = lv._max.visitDate; });
  }

  const dealersWithInfo = dealers.map(d => {
    const lastVisit = lastVisitMap[d.id];
    const daysSinceVisit = lastVisit ? Math.floor((now - new Date(lastVisit)) / 86400000) : null;
    return { ...d, lastVisit, daysSinceVisit, needsAttention: daysSinceVisit === null || daysSinceVisit > 30 };
  });

  res.json({ dealers: dealersWithInfo, total, page: parseInt(page), pages: Math.ceil(total / parseInt(limit)) });
};

const getDealer = async (req, res) => {
  const dealer = await prisma.dealer.findUnique({
    where: { id: req.params.id },
    include: {
      assignments: {
        include: {
          salesman: { select: { id: true, name: true, phone: true } },
        },
      },
    },
  });
  if (!dealer) return res.status(404).json({ message: 'Dealer not found' });

  // Get BM assignments separately
  const bmAssignments = await prisma.dealerAssignment.findMany({
    where: { dealerId: req.params.id, bmId: { not: null } },
    include: { assigner: { select: { id: true, name: true } } },
  });
  // Get salesman assignments
  const salesmanAssignments = dealer.assignments.filter(a => a.salesmanId);

  // Fetch BM details
  const bmIds = [...new Set(bmAssignments.map(a => a.bmId).filter(Boolean))];
  const bms = bmIds.length > 0 ? await prisma.user.findMany({ where: { id: { in: bmIds } }, select: { id: true, name: true, phone: true, region: true } }) : [];

  res.json({ ...dealer, bmMappings: bms, salesmanMappings: salesmanAssignments.map(a => a.salesman).filter(Boolean) });
};

const getDealerVisits = async (req, res) => {
  const { month, year, visitorRole, page = 1, limit = 20 } = req.query;
  const where = { dealerId: req.params.id };
  if (month) where.month = parseInt(month);
  if (year) where.year = parseInt(year);
  if (visitorRole) where.visitorRole = visitorRole;
  const [visits, total] = await Promise.all([
    prisma.visit.findMany({ where, include: { visitor: { select: { id: true, name: true, role: true } } }, orderBy: { visitDate: 'desc' }, skip: (parseInt(page) - 1) * parseInt(limit), take: parseInt(limit) }),
    prisma.visit.count({ where }),
  ]);
  res.json({ visits, total });
};

const createDealer = async (req, res) => {
  try {
    const dealer = await prisma.dealer.create({ data: req.body });
    res.status(201).json(dealer);
  } catch (err) {
    if (err.code === 'P2002') return res.status(400).json({ message: 'Dealer code already exists' });
    res.status(500).json({ message: err.message });
  }
};

const updateDealer = async (req, res) => {
  const dealer = await prisma.dealer.update({ where: { id: req.params.id }, data: req.body });
  res.json(dealer);
};

const toggleDealer = async (req, res) => {
  const dealer = await prisma.dealer.findUnique({ where: { id: req.params.id } });
  const updated = await prisma.dealer.update({ where: { id: req.params.id }, data: { isActive: !dealer.isActive } });
  res.json(updated);
};

// Assign BM to dealer (by dealer code — primary mapping)
const assignBMToDealer = async (req, res) => {
  const { bmId } = req.body;
  const dealerId = req.params.id;
  if (!bmId) return res.status(400).json({ message: 'bmId required' });
  try {
    // Check if already assigned
    const existing = await prisma.dealerAssignment.findFirst({ where: { dealerId, bmId } });
    if (existing) return res.status(400).json({ message: 'This BM is already assigned to this dealer' });
    const assignment = await prisma.dealerAssignment.create({
      data: { dealerId, bmId, assignedBy: req.user.id, isPrimary: true },
    });
    res.json({ message: 'BM assigned to dealer', assignment });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Assign salesman to dealer (secondary — who visits)
const assignSalesmanToDealer = async (req, res) => {
  const { salesmanId } = req.body;
  const dealerId = req.params.id;
  if (!salesmanId) return res.status(400).json({ message: 'salesmanId required' });
  try {
    const existing = await prisma.dealerAssignment.findFirst({ where: { dealerId, salesmanId } });
    if (existing) return res.status(400).json({ message: 'This salesman is already assigned to this dealer' });
    const assignment = await prisma.dealerAssignment.create({
      data: { dealerId, salesmanId, assignedBy: req.user.id, isPrimary: false },
    });
    res.json({ message: 'Salesman assigned to dealer', assignment });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Remove assignment
const removeAssignment = async (req, res) => {
  await prisma.dealerAssignment.deleteMany({
    where: { dealerId: req.params.id, ...(req.body.bmId ? { bmId: req.body.bmId } : { salesmanId: req.body.salesmanId }) },
  });
  res.json({ message: 'Assignment removed' });
};

module.exports = { getDealers, getDealer, getDealerVisits, createDealer, updateDealer, toggleDealer, assignBMToDealer, assignSalesmanToDealer, removeAssignment };
