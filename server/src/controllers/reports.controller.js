const { PrismaClient } = require('@prisma/client');
const ExcelJS = require('exceljs');
const prisma = new PrismaClient();

const dealerVisitReport = async (req, res) => {
  const { dealerId, month, year, fromDate, toDate } = req.query;
  if (!dealerId) return res.status(400).json({ message: 'dealerId required' });
  const where = { dealerId };
  if (fromDate && toDate) { where.visitDate = { gte: new Date(fromDate), lte: new Date(toDate + 'T23:59:59') }; }
  else { if (month) where.month = parseInt(month); if (year) where.year = parseInt(year); }
  const [dealer, visits, salesmanCount, bmCount] = await Promise.all([
    prisma.dealer.findUnique({ where: { id: dealerId } }),
    prisma.visit.findMany({ where, include: { visitor: { select: { name: true, role: true, phone: true } } }, orderBy: { visitDate: 'desc' } }),
    prisma.visit.count({ where: { ...where, visitorRole: 'SALESMAN' } }),
    prisma.visit.count({ where: { ...where, visitorRole: 'BM' } }),
  ]);
  res.json({ dealer, visits, summary: { total: visits.length, salesmanVisits: salesmanCount, bmVisits: bmCount } });
};

const salesmanPerformanceReport = async (req, res) => {
  const { salesmanId } = req.query;
  const now = new Date();
  const sm = salesmanId || (req.user.role === 'SALESMAN' ? req.user.id : null);
  if (!sm) return res.status(400).json({ message: 'salesmanId required' });
  const results = [];
  let y = now.getFullYear(); let m = 1;
  const endY = now.getFullYear(); const endM = now.getMonth() + 1;
  while (y < endY || (y === endY && m <= endM)) {
    const [target, done] = await Promise.all([
      prisma.visitTarget.findUnique({ where: { salesmanId_targetMonth_targetYear: { salesmanId: sm, targetMonth: m, targetYear: y } } }),
      prisma.visit.count({ where: { visitorId: sm, month: m, year: y, status: 'COMPLETED' } }),
    ]);
    const uniqueDealers = await prisma.visit.findMany({ where: { visitorId: sm, month: m, year: y }, select: { dealerId: true }, distinct: ['dealerId'] });
    results.push({ month: m, year: y, target: target?.targetCount || 0, done, pct: target?.targetCount > 0 ? Math.round((done / target.targetCount) * 100) : 0, uniqueDealers: uniqueDealers.length });
    m++; if (m > 12) { m = 1; y++; }
  }
  const salesman = await prisma.user.findUnique({ where: { id: sm }, select: { name: true, email: true, region: true } });
  res.json({ salesman, results });
};

const salesmanDateRangeReport = async (req, res) => {
  const { salesmanId, fromDate, toDate, dealerId } = req.query;
  const now = new Date();
  const where = {};
  if (req.user.role === 'SALESMAN') { where.visitorId = req.user.id; }
  else if (salesmanId) { where.visitorId = salesmanId; }
  else if (req.user.role === 'BM') {
    const team = await prisma.user.findMany({ where: { bmId: req.user.id }, select: { id: true } });
    where.visitorId = { in: [req.user.id, ...team.map(t => t.id)] };
  } else if (req.user.role === 'BH') {
    const bms = await prisma.user.findMany({ where: { bhId: req.user.id }, select: { id: true } });
    const bmIds = bms.map(b => b.id);
    const salesmen = await prisma.user.findMany({ where: { bmId: { in: bmIds } }, select: { id: true } });
    where.visitorId = { in: [...bmIds, ...salesmen.map(s => s.id)] };
  }
  const from = fromDate ? new Date(fromDate) : new Date(now.getFullYear(), now.getMonth(), 1);
  const to = toDate ? new Date(toDate + 'T23:59:59') : new Date();
  where.visitDate = { gte: from, lte: to };
  if (dealerId) where.dealerId = dealerId;
  const [visits, salesmanInfo] = await Promise.all([
    prisma.visit.findMany({ where, include: { dealer: { select: { name: true, city: true, dealerCode: true } }, visitor: { select: { name: true, role: true } } }, orderBy: { visitDate: 'desc' } }),
    salesmanId ? prisma.user.findUnique({ where: { id: salesmanId }, select: { name: true, region: true } }) : null,
  ]);
  const byVisitor = {};
  visits.forEach(v => { const key = v.visitorId; if (!byVisitor[key]) byVisitor[key] = { name: v.visitor.name, role: v.visitorRole, count: 0 }; byVisitor[key].count++; });
  res.json({ visits, summary: { total: visits.length, fromDate: from, toDate: to, salesman: salesmanInfo, byVisitor: Object.values(byVisitor) } });
};

const monthlySummary = async (req, res) => {
  const now = new Date();
  const month = parseInt(req.query.month) || now.getMonth() + 1;
  const year = parseInt(req.query.year) || now.getFullYear();
  let salesmanWhere = { role: 'SALESMAN', isActive: true };
  if (req.user.role === 'BM') salesmanWhere.bmId = req.user.id;
  else if (req.user.role === 'BH') {
    const bms = await prisma.user.findMany({ where: { bhId: req.user.id }, select: { id: true } });
    salesmanWhere.bmId = { in: bms.map(b => b.id) };
  }
  const salesmen = await prisma.user.findMany({ where: salesmanWhere, select: { id: true, name: true } });
  const salesmanIds = salesmen.map(s => s.id);
  const [targets, doneCounts, dealerRows] = await Promise.all([
    prisma.visitTarget.findMany({ where: { salesmanId: { in: salesmanIds }, targetMonth: month, targetYear: year } }),
    prisma.visit.groupBy({ by: ['visitorId'], where: { visitorId: { in: salesmanIds }, month, year, status: 'COMPLETED' }, _count: { id: true } }),
    prisma.visit.findMany({ where: { visitorId: { in: salesmanIds }, month, year }, select: { visitorId: true, dealerId: true }, distinct: ['visitorId', 'dealerId'] }),
  ]);
  const targetMap = {}; targets.forEach(t => { targetMap[t.salesmanId] = t.targetCount; });
  const doneMap = {}; doneCounts.forEach(d => { doneMap[d.visitorId] = d._count.id; });
  const dealerCountMap = {}; dealerRows.forEach(r => { dealerCountMap[r.visitorId] = (dealerCountMap[r.visitorId] || 0) + 1; });
  const result = salesmen.map(sm => ({ ...sm, target: targetMap[sm.id] || 0, done: doneMap[sm.id] || 0, pct: targetMap[sm.id] > 0 ? Math.round(((doneMap[sm.id] || 0) / targetMap[sm.id]) * 100) : 0, dealersCovered: dealerCountMap[sm.id] || 0 }));
  let bmVisitsWhere = { visitorRole: 'BM', month, year };
  if (req.user.role === 'BM') bmVisitsWhere.visitorId = req.user.id;
  const bmVisits = await prisma.visit.count({ where: bmVisitsWhere });
  const heatmapVisits = await prisma.visit.findMany({ where: { month, year, visitorId: { in: salesmanIds } }, select: { visitDate: true } });
  const heatmap = {};
  heatmapVisits.forEach(v => { const d = new Date(v.visitDate).toISOString().split('T')[0]; heatmap[d] = (heatmap[d] || 0) + 1; });
  res.json({ month, year, salesmen: result, bmVisits, heatmap });
};

const dealerCoverageReport = async (req, res) => {
  const now = new Date();
  const month = parseInt(req.query.month) || now.getMonth() + 1;
  const year = parseInt(req.query.year) || now.getFullYear();
  const dealers = await prisma.dealer.findMany({ where: { isActive: true }, orderBy: { name: 'asc' } });
  const dealerIds = dealers.map(d => d.id);
  const [monthCounts, lastVisits] = await Promise.all([
    prisma.visit.groupBy({ by: ['dealerId'], where: { dealerId: { in: dealerIds }, month, year }, _count: { id: true } }),
    prisma.visit.groupBy({ by: ['dealerId'], where: { dealerId: { in: dealerIds }, status: 'COMPLETED' }, _max: { visitDate: true } }),
  ]);
  const monthCountMap = {}; monthCounts.forEach(m => { monthCountMap[m.dealerId] = m._count.id; });
  const lastVisitMap = {}; lastVisits.forEach(l => { lastVisitMap[l.dealerId] = l._max.visitDate; });
  const result = dealers.map(d => {
    const total = monthCountMap[d.id] || 0;
    const lastVisited = lastVisitMap[d.id];
    const daysSince = lastVisited ? Math.floor((new Date() - new Date(lastVisited)) / 86400000) : null;
    return { ...d, visitsThisMonth: total, lastVisited, daysSinceVisit: daysSince, neverVisited: !lastVisited, needsAttention: !lastVisited || daysSince > 30 };
  });
  result.sort((a, b) => a.visitsThisMonth - b.visitsThisMonth);
  res.json(result);
};

const purposeAnalysis = async (req, res) => {
  const now = new Date();
  const month = parseInt(req.query.month) || now.getMonth() + 1;
  const year = parseInt(req.query.year) || now.getFullYear();
  const where = { month, year };
  if (req.user.role === 'SALESMAN') { where.visitorId = req.user.id; }
  else if (req.user.role === 'BM') { const team = await prisma.user.findMany({ where: { bmId: req.user.id }, select: { id: true } }); where.visitorId = { in: [req.user.id, ...team.map(t => t.id)] }; }
  else if (req.user.role === 'BH') { const bms = await prisma.user.findMany({ where: { bhId: req.user.id }, select: { id: true } }); const bmIds = bms.map(b => b.id); const sms = await prisma.user.findMany({ where: { bmId: { in: bmIds } }, select: { id: true } }); where.visitorId = { in: [...bmIds, ...sms.map(s => s.id)] }; }
  const grouped = await prisma.visit.groupBy({ by: ['purpose'], where, _count: { id: true }, orderBy: { _count: { id: 'desc' } } });
  const total = grouped.reduce((s, g) => s + g._count.id, 0);
  res.json({ total, breakdown: grouped.map(g => ({ purpose: g.purpose, count: g._count.id, pct: total > 0 ? Math.round((g._count.id / total) * 100) : 0 })) });
};

const bmVsSalesmanReport = async (req, res) => {
  const { dealerId } = req.query;
  if (!dealerId) return res.status(400).json({ message: 'dealerId required' });
  const months = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) { const d = new Date(now.getFullYear(), now.getMonth() - i, 1); months.push({ month: d.getMonth() + 1, year: d.getFullYear() }); }
  const dealer = await prisma.dealer.findUnique({ where: { id: dealerId } });
  const result = await Promise.all(months.map(async ({ month, year }) => {
    const [salesman, bm] = await Promise.all([
      prisma.visit.count({ where: { dealerId, month, year, visitorRole: 'SALESMAN' } }),
      prisma.visit.count({ where: { dealerId, month, year, visitorRole: 'BM' } }),
    ]);
    return { month, year, label: `${month}/${year}`, salesmanVisits: salesman, bmVisits: bm };
  }));
  res.json({ dealer, data: result });
};

const exportExcel = async (req, res) => {
  const { type, dealerId, salesmanId, month, year, fromDate, toDate } = req.query;
  const workbook = new ExcelJS.Workbook();
  const ws = workbook.addWorksheet('Report');
  const headerStyle = { font: { bold: true, color: { argb: 'FFFFFFFF' } }, fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1A56DB' } } };

  if (type === 'dealer-visits') {
    const where = { dealerId };
    if (fromDate && toDate) { where.visitDate = { gte: new Date(fromDate), lte: new Date(toDate + 'T23:59:59') }; }
    else { if (month) where.month = parseInt(month); if (year) where.year = parseInt(year); }
    const visits = await prisma.visit.findMany({ where, include: { visitor: { select: { name: true, role: true } } }, orderBy: { visitDate: 'desc' } });
    const dealer = await prisma.dealer.findUnique({ where: { id: dealerId } });
    ws.columns = [{ header: 'Visit Date', key: 'date', width: 15 }, { header: 'Upload Time', key: 'uploadedAt', width: 22 }, { header: 'Visitor', key: 'visitor', width: 20 }, { header: 'Role', key: 'role', width: 12 }, { header: 'Purpose', key: 'purpose', width: 20 }, { header: 'Remarks', key: 'remarks', width: 40 }, { header: 'Outcome', key: 'outcome', width: 30 }, { header: 'Status', key: 'status', width: 12 }];
    Object.assign(ws.getRow(1), headerStyle);
    visits.forEach(v => ws.addRow({ date: new Date(v.visitDate).toLocaleDateString('en-IN'), uploadedAt: new Date(v.createdAt).toLocaleString('en-IN'), visitor: v.visitor.name, role: v.visitorRole, purpose: v.purpose, remarks: v.remarks, outcome: v.outcome, status: v.status }));
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${dealer?.name || 'dealer'}-visits.xlsx"`);
  } else if (type === 'monthly-summary') {
    const salesmen = await prisma.user.findMany({ where: { role: 'SALESMAN' }, select: { id: true, name: true } });
    ws.columns = [{ header: 'Salesman', key: 'name', width: 20 }, { header: 'Target', key: 'target', width: 10 }, { header: 'Visits Done', key: 'done', width: 12 }, { header: 'Achievement %', key: 'pct', width: 15 }];
    Object.assign(ws.getRow(1), headerStyle);
    for (const sm of salesmen) {
      const [target, done] = await Promise.all([prisma.visitTarget.findUnique({ where: { salesmanId_targetMonth_targetYear: { salesmanId: sm.id, targetMonth: parseInt(month), targetYear: parseInt(year) } } }), prisma.visit.count({ where: { visitorId: sm.id, month: parseInt(month), year: parseInt(year), status: 'COMPLETED' } })]);
      ws.addRow({ name: sm.name, target: target?.targetCount || 0, done, pct: target?.targetCount > 0 ? Math.round((done / target.targetCount) * 100) : 0 });
    }
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="monthly-summary-${month}-${year}.xlsx"`);
  } else if (type === 'date-range') {
    const where = {};
    if (salesmanId) where.visitorId = salesmanId;
    if (fromDate && toDate) where.visitDate = { gte: new Date(fromDate), lte: new Date(toDate + 'T23:59:59') };
    const visits = await prisma.visit.findMany({ where, include: { dealer: { select: { name: true, city: true, dealerCode: true } }, visitor: { select: { name: true } } }, orderBy: { visitDate: 'desc' } });
    ws.columns = [{ header: 'Visit Date', key: 'date', width: 15 }, { header: 'Upload Time', key: 'uploadedAt', width: 22 }, { header: 'Salesman', key: 'salesman', width: 20 }, { header: 'Role', key: 'role', width: 12 }, { header: 'Dealer', key: 'dealer', width: 25 }, { header: 'City', key: 'city', width: 15 }, { header: 'Code', key: 'dealerCode', width: 12 }, { header: 'Purpose', key: 'purpose', width: 20 }, { header: 'Remarks', key: 'remarks', width: 40 }, { header: 'Outcome', key: 'outcome', width: 30 }, { header: 'Status', key: 'status', width: 12 }];
    Object.assign(ws.getRow(1), headerStyle);
    visits.forEach(v => ws.addRow({ date: new Date(v.visitDate).toLocaleDateString('en-IN'), uploadedAt: new Date(v.createdAt).toLocaleString('en-IN'), salesman: v.visitor.name, role: v.visitorRole, dealer: v.dealer?.name, city: v.dealer?.city, dealerCode: v.dealer?.dealerCode, purpose: v.purpose, remarks: v.remarks, outcome: v.outcome, status: v.status }));
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="visits-${fromDate}-to-${toDate}.xlsx"`);
  }
  await workbook.xlsx.write(res);
  res.end();
};

module.exports = { dealerVisitReport, salesmanPerformanceReport, salesmanDateRangeReport, monthlySummary, dealerCoverageReport, purposeAnalysis, bmVsSalesmanReport, exportExcel };
