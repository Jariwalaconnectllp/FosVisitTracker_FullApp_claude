const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const getMyTargets = async (req, res) => {
  const targets = await prisma.visitTarget.findMany({
    where: { salesmanId: req.user.id },
    orderBy: [{ targetYear: 'desc' }, { targetMonth: 'desc' }],
    include: { setBM: { select: { name: true } } },
  });

  const withActuals = await Promise.all(targets.map(async (t) => {
    const done = await prisma.visit.count({ where: { visitorId: req.user.id, month: t.targetMonth, year: t.targetYear, status: 'COMPLETED' } });
    return { ...t, visitsDone: done, achievementPct: t.targetCount > 0 ? Math.round((done / t.targetCount) * 100) : 0 };
  }));

  res.json(withActuals);
};

const getTeamTargets = async (req, res) => {
  const { month, year } = req.query;
  const now = new Date();
  const m = parseInt(month) || now.getMonth() + 1;
  const y = parseInt(year) || now.getFullYear();

  const team = await prisma.user.findMany({ where: { bmId: req.user.id, isActive: true }, select: { id: true, name: true, email: true, phone: true } });
  const teamIds = team.map(t => t.id);

  const [targets, visitCounts] = await Promise.all([
    prisma.visitTarget.findMany({ where: { salesmanId: { in: teamIds }, targetMonth: m, targetYear: y } }),
    prisma.visit.groupBy({ by: ['visitorId'], where: { visitorId: { in: teamIds }, month: m, year: y, status: 'COMPLETED' }, _count: { id: true } }),
  ]);

  const targetMap = {};
  targets.forEach(t => { targetMap[t.salesmanId] = t; });
  const doneMap = {};
  visitCounts.forEach(v => { doneMap[v.visitorId] = v._count.id; });

  const result = team.map((sm) => {
    const target = targetMap[sm.id];
    const done = doneMap[sm.id] || 0;
    return { ...sm, target: target?.targetCount || 0, targetId: target?.id, visitsDone: done, achievementPct: target?.targetCount > 0 ? Math.round((done / target.targetCount) * 100) : 0 };
  });

  res.json(result);
};

const setTarget = async (req, res) => {
  const { salesmanId, targetMonth, targetYear, targetCount } = req.body;
  const target = await prisma.visitTarget.upsert({
    where: { salesmanId_targetMonth_targetYear: { salesmanId, targetMonth: parseInt(targetMonth), targetYear: parseInt(targetYear) } },
    update: { targetCount: parseInt(targetCount), setBmId: req.user.id },
    create: { salesmanId, setBmId: req.user.id, targetMonth: parseInt(targetMonth), targetYear: parseInt(targetYear), targetCount: parseInt(targetCount) },
  });

  await prisma.notification.create({
    data: { userId: salesmanId, title: 'Visit Target Updated', message: `Your visit target for month ${targetMonth}/${targetYear} has been set to ${targetCount} visits.`, type: 'TARGET_SET' },
  });

  res.json(target);
};

const setBulkTargets = async (req, res) => {
  const { salesmanIds, targetMonth, targetYear, targetCount } = req.body;
  const results = await Promise.all(salesmanIds.map(salesmanId =>
    prisma.visitTarget.upsert({
      where: { salesmanId_targetMonth_targetYear: { salesmanId, targetMonth: parseInt(targetMonth), targetYear: parseInt(targetYear) } },
      update: { targetCount: parseInt(targetCount), setBmId: req.user.id },
      create: { salesmanId, setBmId: req.user.id, targetMonth: parseInt(targetMonth), targetYear: parseInt(targetYear), targetCount: parseInt(targetCount) },
    })
  ));
  res.json({ message: `Targets set for ${results.length} salesmen`, results });
};

module.exports = { getMyTargets, getTeamTargets, setTarget, setBulkTargets };
