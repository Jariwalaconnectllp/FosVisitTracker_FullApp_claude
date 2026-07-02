const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

const getSalesmen = async (req, res) => {
  const where = req.user.role === 'BM' ? { bmId: req.user.id } : { role: 'SALESMAN' };
  const salesmen = await prisma.user.findMany({
    where: { ...where, role: 'SALESMAN' },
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
      data: { name, email: email.toLowerCase(), password: hashed, phone, region, role: 'SALESMAN', bmId },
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

const getBMs = async (req, res) => {
  const bms = await prisma.user.findMany({
    where: { role: 'BM' },
    select: { id: true, name: true, email: true, phone: true, region: true, isActive: true, createdAt: true },
    orderBy: { name: 'asc' },
  });

  // Add team size for each BM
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
    select: { id: true, name: true, email: true, phone: true, region: true, isActive: true, createdAt: true },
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
    const user = await prisma.user.update({
      where: { id: req.params.id },
      data,
      select: { id: true, name: true, email: true, phone: true, region: true, isActive: true },
    });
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
    const { name, email, phone, region, password } = req.body;
    if (!name || !email) return res.status(400).json({ message: 'Name and email are required' });
    const hashed = await bcrypt.hash(password || 'BM@1234', 10);
    const user = await prisma.user.create({
      data: { name, email: email.toLowerCase().trim(), password: hashed, phone, region, role: 'BM' },
    });
    const { password: _, ...out } = user;
    res.status(201).json(out);
  } catch (err) {
    if (err.code === 'P2002') return res.status(400).json({ message: 'Email already exists' });
    res.status(500).json({ message: err.message });
  }
};

module.exports = { getSalesmen, getSalesman, createSalesman, updateSalesman, toggleSalesman, getBMs, getBM, updateBM, toggleBM, createBM };
