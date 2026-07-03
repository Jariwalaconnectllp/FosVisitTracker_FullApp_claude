const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const ExcelJS = require('exceljs');
const prisma = new PrismaClient();

// ── IMPORT DEALERS ────────────────────────────────────────────
const importDealers = async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'No file uploaded' });
  try {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(req.file.buffer);
    const ws = workbook.worksheets[0];
    const results = { success: 0, failed: 0, errors: [] };
    const rows = [];
    ws.eachRow((row, rowNum) => {
      if (rowNum === 1) return;
      const vals = row.values;
      if (!vals[1] && !vals[2]) return;
      rows.push({ rowNum, vals });
    });
    for (const { rowNum, vals } of rows) {
      try {
        const dealerCode = String(vals[1] || '').trim();
        const name = String(vals[2] || '').trim();
        const shopName = String(vals[3] || '').trim();
        const phone = String(vals[4] || '').trim();
        const city = String(vals[5] || '').trim();
        const region = String(vals[6] || '').trim();
        const address = String(vals[7] || '').trim();
        const category = String(vals[8] || 'GENERAL').trim().toUpperCase();
        const bmEmail = String(vals[9] || '').trim().toLowerCase(); // NEW: BM email for mapping

        if (!dealerCode || !name) { results.errors.push(`Row ${rowNum}: Dealer Code and Name required`); results.failed++; continue; }
        const validCats = ['PLATINUM', 'GOLD', 'SILVER', 'GENERAL'];
        const finalCategory = validCats.includes(category) ? category : 'GENERAL';

        const dealer = await prisma.dealer.upsert({
          where: { dealerCode },
          update: { name, shopName, phone, city, region, address, category: finalCategory },
          create: { dealerCode, name, shopName, phone, city, region, address, category: finalCategory },
        });

        // If BM email provided, assign BM to this dealer
        if (bmEmail) {
          const bm = await prisma.user.findFirst({ where: { email: { equals: bmEmail, mode: 'insensitive' }, role: 'BM' } });
          if (bm) {
            const exists = await prisma.dealerAssignment.findFirst({ where: { dealerId: dealer.id, bmId: bm.id } });
            if (!exists) {
              await prisma.dealerAssignment.create({ data: { dealerId: dealer.id, bmId: bm.id, assignedBy: req.user.id, isPrimary: true } });
            }
          }
        }
        results.success++;
      } catch (err) {
        results.errors.push(`Row ${rowNum}: ${err.message}`);
        results.failed++;
      }
    }
    res.json({ message: `Import complete: ${results.success} dealers added/updated, ${results.failed} failed`, ...results });
  } catch (err) {
    res.status(500).json({ message: 'Failed to parse file: ' + err.message });
  }
};

// ── IMPORT SALESMEN ──────────────────────────────────────────
const importSalesmen = async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'No file uploaded' });
  try {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(req.file.buffer);
    const ws = workbook.worksheets[0];
    const results = { success: 0, failed: 0, errors: [] };
    const rows = [];
    ws.eachRow((row, rowNum) => {
      if (rowNum === 1) return;
      const vals = row.values;
      if (!vals[1] && !vals[2]) return;
      rows.push({ rowNum, vals });
    });
    for (const { rowNum, vals } of rows) {
      try {
        const name = String(vals[1] || '').trim();
        const email = String(vals[2] || '').trim().toLowerCase();
        const phone = String(vals[3] || '').trim();
        const region = String(vals[4] || '').trim();
        const password = String(vals[5] || '').trim();
        const bmEmail = String(vals[6] || '').trim().toLowerCase(); // BM email to link

        if (!name || !email) { results.errors.push(`Row ${rowNum}: Name and Email required`); results.failed++; continue; }

        let bmId = req.user.role === 'BM' ? req.user.id : null;
        if (bmEmail) {
          const bm = await prisma.user.findFirst({ where: { email: { equals: bmEmail, mode: 'insensitive' }, role: 'BM' } });
          if (bm) bmId = bm.id;
        }

        const existing = await prisma.user.findFirst({ where: { email: { equals: email, mode: 'insensitive' } } });
        if (existing) {
          await prisma.user.update({ where: { id: existing.id }, data: { name, phone, region, ...(bmId && { bmId }) } });
        } else {
          const hashed = await bcrypt.hash(password || 'Sales@1234', 10);
          await prisma.user.create({ data: { name, email, phone, region, password: hashed, role: 'SALESMAN', bmId } });
        }
        results.success++;
      } catch (err) {
        results.errors.push(`Row ${rowNum}: ${err.message}`);
        results.failed++;
      }
    }
    res.json({ message: `Import complete: ${results.success} salesmen added/updated, ${results.failed} failed`, ...results });
  } catch (err) {
    res.status(500).json({ message: 'Failed to parse file: ' + err.message });
  }
};

// ── TEMPLATES ────────────────────────────────────────────────
const dealerTemplate = async (req, res) => {
  const workbook = new ExcelJS.Workbook();
  const ws = workbook.addWorksheet('Dealers');
  ws.columns = [
    { header: 'Dealer Code *', key: 'dealerCode', width: 15 },
    { header: 'Dealer Name *', key: 'name', width: 25 },
    { header: 'Shop Name', key: 'shopName', width: 30 },
    { header: 'Phone', key: 'phone', width: 15 },
    { header: 'City', key: 'city', width: 15 },
    { header: 'Region', key: 'region', width: 15 },
    { header: 'Address', key: 'address', width: 35 },
    { header: 'Category (PLATINUM/GOLD/SILVER/GENERAL)', key: 'category', width: 42 },
    { header: 'BM Email (to auto-assign BM)', key: 'bmEmail', width: 30 },
  ];
  ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1A56DB' } };
  ws.getRow(1).height = 22;
  ws.addRow(['GJ001', 'Haresh Electricals', 'Haresh Elec & HW', '9876543210', 'Surat', 'Gujarat', 'Ring Road, Surat', 'PLATINUM', 'bm1@yourcompany.com']);
  ws.addRow(['GJ002', 'Bhavesh Trading', 'Bhavesh Trading Co', '9876543211', 'Ahmedabad', 'Gujarat', 'CG Road, Ahmedabad', 'GOLD', 'bm1@yourcompany.com']);
  ws.addRow([]);
  const note = ws.addRow(['← Fill from row 2. Do NOT change headers. Dealer Code is unique key (updates if exists). BM Email in col I auto-assigns the BM.']);
  note.font = { italic: true, color: { argb: 'FF888888' } };
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename="dealer-import-template.xlsx"');
  await workbook.xlsx.write(res);
  res.end();
};

const salesmanTemplate = async (req, res) => {
  const workbook = new ExcelJS.Workbook();
  const ws = workbook.addWorksheet('Salesmen');
  ws.columns = [
    { header: 'Full Name *', key: 'name', width: 25 },
    { header: 'Email *', key: 'email', width: 32 },
    { header: 'Phone', key: 'phone', width: 15 },
    { header: 'Region', key: 'region', width: 20 },
    { header: 'Initial Password (blank = Sales@1234)', key: 'password', width: 38 },
    { header: 'BM Email (to link salesman to BM)', key: 'bmEmail', width: 32 },
  ];
  ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1A56DB' } };
  ws.getRow(1).height = 22;
  ws.addRow(['Amit Patel', 'amit.patel@yourcompany.com', '9876543210', 'Gujarat', '', 'bm1@yourcompany.com']);
  ws.addRow(['Suresh Kumar', 'suresh.kumar@yourcompany.com', '9876543211', 'Maharashtra', '', 'bm2@yourcompany.com']);
  ws.addRow([]);
  const note = ws.addRow(['← Fill from row 2. BM Email in col F auto-links salesman to their BM. A salesman can appear in multiple rows with different BMs.']);
  note.font = { italic: true, color: { argb: 'FF888888' } };
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename="salesman-import-template.xlsx"');
  await workbook.xlsx.write(res);
  res.end();
};

// ── BM TEMPLATE ───────────────────────────────────────────────
const bmTemplate = async (req, res) => {
  const workbook = new ExcelJS.Workbook();
  const ws = workbook.addWorksheet('BranchManagers');
  ws.columns = [
    { header: 'Full Name *', key: 'name', width: 25 },
    { header: 'Email *', key: 'email', width: 32 },
    { header: 'Phone', key: 'phone', width: 15 },
    { header: 'Region', key: 'region', width: 20 },
    { header: 'Initial Password (blank = BM@1234)', key: 'password', width: 38 },
    { header: 'Business Head Email (to link BM to BH)', key: 'bhEmail', width: 35 },
  ];
  ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1A56DB' } };
  ws.getRow(1).height = 22;
  ws.addRow(['Rajesh Sharma', 'rajesh.sharma@yourcompany.com', '9876543210', 'Gujarat', '', 'bh1@yourcompany.com']);
  ws.addRow(['Priya Mehta', 'priya.mehta@yourcompany.com', '9876543211', 'Maharashtra', '', 'bh1@yourcompany.com']);
  ws.addRow([]);
  const note = ws.addRow(['← Fill from row 2. BH Email in col F auto-links this BM to their Business Head.']);
  note.font = { italic: true, color: { argb: 'FF888888' } };
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename="bm-import-template.xlsx"');
  await workbook.xlsx.write(res);
  res.end();
};

// ── IMPORT BMs ────────────────────────────────────────────────
const importBMs = async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'No file uploaded' });
  try {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(req.file.buffer);
    const ws = workbook.worksheets[0];
    const results = { success: 0, failed: 0, errors: [] };
    const rows = [];
    ws.eachRow((row, rowNum) => { if (rowNum === 1) return; const vals = row.values; if (!vals[1] && !vals[2]) return; rows.push({ rowNum, vals }); });
    for (const { rowNum, vals } of rows) {
      try {
        const name = String(vals[1] || '').trim();
        const email = String(vals[2] || '').trim().toLowerCase();
        const phone = String(vals[3] || '').trim();
        const region = String(vals[4] || '').trim();
        const password = String(vals[5] || '').trim();
        const bhEmail = String(vals[6] || '').trim().toLowerCase();
        if (!name || !email) { results.errors.push(`Row ${rowNum}: Name and Email required`); results.failed++; continue; }
        let bhId = null;
        if (bhEmail) { const bh = await prisma.user.findFirst({ where: { email: { equals: bhEmail, mode: 'insensitive' }, role: 'BH' } }); if (bh) bhId = bh.id; }
        const existing = await prisma.user.findFirst({ where: { email: { equals: email, mode: 'insensitive' } } });
        if (existing) {
          await prisma.user.update({ where: { id: existing.id }, data: { name, phone, region, ...(bhId && { bhId }) } });
        } else {
          const hashed = await bcrypt.hash(password || 'BM@1234', 10);
          await prisma.user.create({ data: { name, email, phone, region, password: hashed, role: 'BM', bhId } });
        }
        results.success++;
      } catch (err) { results.errors.push(`Row ${rowNum}: ${err.message}`); results.failed++; }
    }
    res.json({ message: `Import complete: ${results.success} BMs added/updated, ${results.failed} failed`, ...results });
  } catch (err) { res.status(500).json({ message: 'Failed to parse file: ' + err.message }); }
};

module.exports = { importDealers, importSalesmen, importBMs, dealerTemplate, salesmanTemplate, bmTemplate };
