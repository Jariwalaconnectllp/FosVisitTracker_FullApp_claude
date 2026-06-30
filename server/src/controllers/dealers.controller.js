const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const getDealers = async (req, res) => {
  const { search, category, city, region, page = 1, limit = 20 } = req.query;
  const where = { isActive: true };
  if (search) where.OR = [{ name: { contains: search, mode: 'insensitive' } }, { shopName: { contains: search, mode: 'insensitive' } }, { dealerCode: { contains: search, mode: 'insensitive' } }];
  if (category) where.category = category;
  if (city) where.city = { contains: city, mode: 'insensitive' };
  if (region) where.region = { contains: region, mode: 'insensitive' };

  // Salesmen only see their assigned dealers
  if (req.user.role === 'SALESMAN') {
    const assignments = await prisma.dealerAssignment.findMany({ where: { salesmanId: req.user.id }, select: { dealerId: true } });
    where.id = { in: assignments.map(a => a.dealerId) };
  }

  const [dealers, total] = await Promise.all([
    prisma.dealer.findMany({ where, orderBy: { name: 'asc' }, skip: (parseInt(page) - 1) * parseInt(limit), take: parseInt(limit) }),
    prisma.dealer.count({ where }),
  ]);

  // Fast: single query to get latest visit dates for all dealers in this page (instead of N queries)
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

  const dealersWithInfo = dealers.map((d) => {
    const lastVisit = lastVisitMap[d.id];
    const daysSinceVisit = lastVisit ? Math.floor((now - new Date(lastVisit)) / 86400000) : null;
    return { ...d, lastVisit, daysSinceVisit, needsAttention: daysSinceVisit === null || daysSinceVisit > 30 };
  });

  res.json({ dealers: dealersWithInfo, total, page: parseInt(page), pages: Math.ceil(total / parseInt(limit)) });
};

const getDealer = async (req, res) => {
  const dealer = await prisma.dealer.findUnique({
    where: { id: req.params.id },
    include: { assignments: { include: { salesman: { select: { id: true, name: true, phone: true } } } } },
  });
  if (!dealer) return res.status(404).json({ message: 'Dealer not found' });
  res.json(dealer);
};

const getDealerVisits = async (req, res) => {
  const { month, year, visitorRole, page = 1, limit = 20 } = req.query;
  const where = { dealerId: req.params.id };
  if (month) where.month = parseInt(month);
  if (year) where.year = parseInt(year);
  if (visitorRole) where.visitorRole = visitorRole;

  const [visits, total] = await Promise.all([
    prisma.visit.findMany({
      where,
      include: { visitor: { select: { id: true, name: true, role: true } } },
      orderBy: { visitDate: 'desc' },
      skip: (parseInt(page) - 1) * parseInt(limit),
      take: parseInt(limit),
    }),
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

const assignDealer = async (req, res) => {
  const { salesmanId, isPrimary } = req.body;
  const assignment = await prisma.dealerAssignment.upsert({
    where: { dealerId_salesmanId: { dealerId: req.params.id, salesmanId } },
    update: { isPrimary: isPrimary ?? true },
    create: { dealerId: req.params.id, salesmanId, assignedBy: req.user.id, isPrimary: isPrimary ?? true },
  });
  res.json(assignment);
};

module.exports = { getDealers, getDealer, getDealerVisits, createDealer, updateDealer, toggleDealer, assignDealer };
