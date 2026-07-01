const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const ExcelJS = require('exceljs');
const prisma = new PrismaClient();

// Import dealers from uploaded Excel
const importDealers = async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'No file uploaded' });

  try {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(req.file.buffer);
    const ws = workbook.worksheets[0];

    const results = { success: 0, failed: 0, errors: [] };

    // Skip header row, process from row 2
    const rows = [];
    ws.eachRow((row, rowNum) => {
      if (rowNum === 1) return; // skip header
      const vals = row.values; // vals[1] is col A, vals[2] is col B, etc.
      if (!vals[1]) return; // skip empty rows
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

        if (!dealerCode || !name) {
          results.errors.push(`Row ${rowNum}: Dealer Code and Name are required`);
          results.failed++;
          continue;
        }

        const validCategories = ['PLATINUM', 'GOLD', 'SILVER', 'GENERAL'];
        const finalCategory = validCategories.includes(category) ? category : 'GENERAL';

        await prisma.dealer.upsert({
          where: { dealerCode },
          update: { name, shopName, phone, city, region, address, category: finalCategory },
          create: { dealerCode, name, shopName, phone, city, region, address, category: finalCategory },
        });
        results.success++;
      } catch (err) {
        results.errors.push(`Row ${rowNum}: ${err.message}`);
        results.failed++;
      }
    }

    res.json({ message: `Import complete: ${results.success} dealers added/updated, ${results.failed} failed`, ...results });
  } catch (err) {
    res.status(500).json({ message: 'Failed to parse Excel file: ' + err.message });
  }
};

// Import salesmen from uploaded Excel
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
      if (!vals[1]) return;
      rows.push({ rowNum, vals });
    });

    for (const { rowNum, vals } of rows) {
      try {
        const name = String(vals[1] || '').trim();
        const email = String(vals[2] || '').trim().toLowerCase();
        const phone = String(vals[3] || '').trim();
        const region = String(vals[4] || '').trim();
        const password = String(vals[5] || 'Sales@1234').trim();

        if (!name || !email) {
          results.errors.push(`Row ${rowNum}: Name and Email are required`);
          results.failed++;
          continue;
        }

        const hashed = await bcrypt.hash(password, 10);

        await prisma.user.upsert({
          where: { email },
          update: { name, phone, region },
          create: { name, email, phone, region, password: hashed, role: 'SALESMAN', bmId: req.user.role === 'BM' ? req.user.id : null },
        });
        results.success++;
      } catch (err) {
        results.errors.push(`Row ${rowNum}: ${err.message}`);
        results.failed++;
      }
    }

    res.json({ message: `Import complete: ${results.success} salesmen added/updated, ${results.failed} failed`, ...results });
  } catch (err) {
    res.status(500).json({ message: 'Failed to parse Excel file: ' + err.message });
  }
};

// Download blank template Excel for dealers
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
    { header: 'Category (PLATINUM/GOLD/SILVER/GENERAL)', key: 'category', width: 40 },
  ];

  // Style header
  ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1A56DB' } };
  ws.getRow(1).height = 20;

  // Add sample rows
  ws.addRow(['GJ001', 'Haresh Electricals', 'Haresh Electricals & Hardware', '9876543210', 'Surat', 'Gujarat', 'Ring Road, Surat', 'PLATINUM']);
  ws.addRow(['GJ002', 'Bhavesh Trading Co', 'Bhavesh Trading', '9876543211', 'Ahmedabad', 'Gujarat', 'CG Road, Ahmedabad', 'GOLD']);

  // Add note row
  ws.addRow([]);
  const noteRow = ws.addRow(['← Fill your data from row 2. Do NOT change column headers. * = Required fields.']);
  noteRow.font = { italic: true, color: { argb: 'FF888888' } };

  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename="dealer-import-template.xlsx"');
  await workbook.xlsx.write(res);
  res.end();
};

// Download blank template Excel for salesmen
const salesmanTemplate = async (req, res) => {
  const workbook = new ExcelJS.Workbook();
  const ws = workbook.addWorksheet('Salesmen');

  ws.columns = [
    { header: 'Full Name *', key: 'name', width: 25 },
    { header: 'Email *', key: 'email', width: 30 },
    { header: 'Phone', key: 'phone', width: 15 },
    { header: 'Region', key: 'region', width: 20 },
    { header: 'Initial Password (leave blank for Sales@1234)', key: 'password', width: 40 },
  ];

  ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1A56DB' } };
  ws.getRow(1).height = 20;

  ws.addRow(['Amit Patel', 'amit.patel@yourcompany.com', '9876543210', 'Gujarat', '']);
  ws.addRow(['Suresh Kumar', 'suresh.kumar@yourcompany.com', '9876543211', 'Maharashtra', '']);

  ws.addRow([]);
  const noteRow = ws.addRow(['← Fill your data from row 2. Do NOT change column headers. * = Required fields.']);
  noteRow.font = { italic: true, color: { argb: 'FF888888' } };

  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename="salesman-import-template.xlsx"');
  await workbook.xlsx.write(res);
  res.end();
};

module.exports = { importDealers, importSalesmen, dealerTemplate, salesmanTemplate };
