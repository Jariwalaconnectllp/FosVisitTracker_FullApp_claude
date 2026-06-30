const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

const now = new Date();
const currentMonth = now.getMonth() + 1;
const currentYear = now.getFullYear();

function monthsAgo(n) {
  const d = new Date();
  d.setMonth(d.getMonth() - n);
  return { month: d.getMonth() + 1, year: d.getFullYear() };
}

function randomDate(monthOffset = 0) {
  const d = new Date();
  d.setMonth(d.getMonth() - monthOffset);
  d.setDate(Math.floor(Math.random() * 25) + 1);
  return d;
}

async function main() {
  console.log('Seeding database...');

  const hash = (pw) => bcrypt.hashSync(pw, 10);

  // Admin
  const admin = await prisma.user.upsert({
    where: { email: 'admin@company.com' },
    update: {},
    create: { name: 'Admin User', email: 'admin@company.com', password: hash('Admin@1234'), role: 'ADMIN', region: 'All India' },
  });

  // BMs
  const bm1 = await prisma.user.upsert({
    where: { email: 'bm1@company.com' },
    update: {},
    create: { name: 'Rajesh Sharma', email: 'bm1@company.com', password: hash('BM@1234'), role: 'BM', region: 'Gujarat' },
  });
  const bm2 = await prisma.user.upsert({
    where: { email: 'bm2@company.com' },
    update: {},
    create: { name: 'Priya Mehta', email: 'bm2@company.com', password: hash('BM@1234'), role: 'BM', region: 'Maharashtra' },
  });

  // Salesmen for BM1
  const salesmenData1 = [
    { name: 'Amit Patel', email: 'salesman1@company.com' },
    { name: 'Suresh Kumar', email: 'salesman2@company.com' },
    { name: 'Vikram Singh', email: 'salesman3@company.com' },
    { name: 'Deepak Joshi', email: 'salesman4@company.com' },
    { name: 'Ravi Gupta', email: 'salesman5@company.com' },
  ];
  const salesmenData2 = [
    { name: 'Neha Desai', email: 'salesman6@company.com' },
    { name: 'Kiran Shah', email: 'salesman7@company.com' },
    { name: 'Manish Verma', email: 'salesman8@company.com' },
    { name: 'Sanjay Rao', email: 'salesman9@company.com' },
    { name: 'Pooja Nair', email: 'salesman10@company.com' },
  ];

  const salesmen1 = [];
  for (const s of salesmenData1) {
    const u = await prisma.user.upsert({
      where: { email: s.email },
      update: {},
      create: { name: s.name, email: s.email, password: hash('Sales@1234'), role: 'SALESMAN', bmId: bm1.id, region: 'Gujarat' },
    });
    salesmen1.push(u);
  }

  const salesmen2 = [];
  for (const s of salesmenData2) {
    const u = await prisma.user.upsert({
      where: { email: s.email },
      update: {},
      create: { name: s.name, email: s.email, password: hash('Sales@1234'), role: 'SALESMAN', bmId: bm2.id, region: 'Maharashtra' },
    });
    salesmen2.push(u);
  }

  // Dealers Gujarat
  const dealersData1 = [
    { name: 'Haresh Electricals', shopName: 'Haresh Electricals & Hardware', city: 'Surat', dealerCode: 'GJ001', category: 'PLATINUM' },
    { name: 'Bhavesh Trading Co', shopName: 'Bhavesh Trading Co.', city: 'Ahmedabad', dealerCode: 'GJ002', category: 'GOLD' },
    { name: 'Mahesh Enterprises', shopName: 'Mahesh Enterprises', city: 'Vadodara', dealerCode: 'GJ003', category: 'GOLD' },
    { name: 'Jitendra Stores', shopName: 'Jitendra General Stores', city: 'Rajkot', dealerCode: 'GJ004', category: 'SILVER' },
    { name: 'Dipak Auto Parts', shopName: 'Dipak Auto Parts & Accessories', city: 'Surat', dealerCode: 'GJ005', category: 'SILVER' },
    { name: 'Paresh Hardware', shopName: 'Paresh Hardware', city: 'Anand', dealerCode: 'GJ006', category: 'GENERAL' },
    { name: 'Kantilal & Sons', shopName: 'Kantilal & Sons', city: 'Gandhinagar', dealerCode: 'GJ007', category: 'GENERAL' },
    { name: 'Nilesh Distributors', shopName: 'Nilesh Distributors Pvt Ltd', city: 'Surat', dealerCode: 'GJ008', category: 'PLATINUM' },
    { name: 'Keyur Agencies', shopName: 'Keyur Agencies', city: 'Bhavnagar', dealerCode: 'GJ009', category: 'SILVER' },
    { name: 'Tushar Electronics', shopName: 'Tushar Electronics Hub', city: 'Ahmedabad', dealerCode: 'GJ010', category: 'GOLD' },
  ];

  const dealersData2 = [
    { name: 'Ramesh Suppliers', shopName: 'Ramesh Suppliers & Co', city: 'Mumbai', dealerCode: 'MH001', category: 'PLATINUM' },
    { name: 'Ganesh Trading', shopName: 'Ganesh Trading Corporation', city: 'Pune', dealerCode: 'MH002', category: 'GOLD' },
    { name: 'Santosh Distributors', shopName: 'Santosh Distributors', city: 'Nashik', dealerCode: 'MH003', category: 'SILVER' },
    { name: 'Anil Wholesale', shopName: 'Anil Wholesale Market', city: 'Nagpur', dealerCode: 'MH004', category: 'GOLD' },
    { name: 'Prakash Enterprises', shopName: 'Prakash Enterprises', city: 'Aurangabad', dealerCode: 'MH005', category: 'SILVER' },
    { name: 'Sunil General Store', shopName: 'Sunil General Store', city: 'Thane', dealerCode: 'MH006', category: 'GENERAL' },
    { name: 'Dilip & Brothers', shopName: 'Dilip & Brothers', city: 'Mumbai', dealerCode: 'MH007', category: 'PLATINUM' },
    { name: 'Vinod Agencies', shopName: 'Vinod Agencies Pvt Ltd', city: 'Pune', dealerCode: 'MH008', category: 'SILVER' },
    { name: 'Ashok Distributors', shopName: 'Ashok Distributors', city: 'Kolhapur', dealerCode: 'MH009', category: 'GENERAL' },
    { name: 'Pramod Electronics', shopName: 'Pramod Electronics & Gadgets', city: 'Navi Mumbai', dealerCode: 'MH010', category: 'GOLD' },
  ];

  const dealers1 = [];
  for (const d of dealersData1) {
    const dealer = await prisma.dealer.upsert({
      where: { dealerCode: d.dealerCode },
      update: {},
      create: { ...d, region: 'Gujarat', address: `${d.city}, Gujarat`, phone: `9${Math.floor(Math.random()*900000000+100000000)}` },
    });
    dealers1.push(dealer);
  }

  const dealers2 = [];
  for (const d of dealersData2) {
    const dealer = await prisma.dealer.upsert({
      where: { dealerCode: d.dealerCode },
      update: {},
      create: { ...d, region: 'Maharashtra', address: `${d.city}, Maharashtra`, phone: `9${Math.floor(Math.random()*900000000+100000000)}` },
    });
    dealers2.push(dealer);
  }

  // Dealer Assignments
  const allSalesmen1 = salesmen1;
  const allSalesmen2 = salesmen2;

  for (let i = 0; i < dealers1.length; i++) {
    const salesman = allSalesmen1[i % allSalesmen1.length];
    const extra = allSalesmen1[(i + 1) % allSalesmen1.length];
    for (const sm of [salesman, extra]) {
      await prisma.dealerAssignment.upsert({
        where: { dealerId_salesmanId: { dealerId: dealers1[i].id, salesmanId: sm.id } },
        update: {},
        create: { dealerId: dealers1[i].id, salesmanId: sm.id, assignedBy: bm1.id, isPrimary: sm.id === salesman.id },
      });
    }
  }

  for (let i = 0; i < dealers2.length; i++) {
    const salesman = allSalesmen2[i % allSalesmen2.length];
    const extra = allSalesmen2[(i + 1) % allSalesmen2.length];
    for (const sm of [salesman, extra]) {
      await prisma.dealerAssignment.upsert({
        where: { dealerId_salesmanId: { dealerId: dealers2[i].id, salesmanId: sm.id } },
        update: {},
        create: { dealerId: dealers2[i].id, salesmanId: sm.id, assignedBy: bm2.id, isPrimary: sm.id === salesman.id },
      });
    }
  }

  // Targets
  const allSalesmen = [...salesmen1, ...salesmen2];
  const bms = [bm1, bm2];
  for (const sm of allSalesmen) {
    const bmId = salesmen1.includes(sm) ? bm1.id : bm2.id;
    for (let offset = 0; offset <= 3; offset++) {
      const { month, year } = monthsAgo(offset);
      await prisma.visitTarget.upsert({
        where: { salesmanId_targetMonth_targetYear: { salesmanId: sm.id, targetMonth: month, targetYear: year } },
        update: {},
        create: { salesmanId: sm.id, setBmId: bmId, targetMonth: month, targetYear: year, targetCount: 50 + Math.floor(Math.random() * 20) },
      });
    }
  }

  // Visits
  const purposes = ['FOLLOW_UP', 'NEW_BUSINESS', 'COMPLAINT', 'DEMO', 'PAYMENT_COLLECTION', 'RELATIONSHIP_VISIT', 'OTHER'];
  const remarksPool = [
    'Discussed new product range and pricing. Dealer showed interest in Q1 offer.',
    'Collected outstanding payment of Rs 45,000. Dealer satisfied with service.',
    'Handled complaint regarding damaged goods. Replacement arranged.',
    'Demo of new product given. Dealer agreed to place trial order.',
    'Regular follow-up visit. Discussed monthly targets and stock levels.',
    'New business discussion. Dealer interested in becoming exclusive partner.',
    'Relationship visit. Discussed market conditions and competitor activity.',
    'Payment collection visit. Partial payment received, balance by month end.',
    'Product demo conducted with dealer staff. Very positive response.',
    'Follow-up on previous complaint. Issue resolved satisfactorily.',
  ];

  let visitCount = 0;
  const allDealers = [...dealers1, ...dealers2];

  for (const sm of allSalesmen) {
    const myDealers = sm.region === 'Gujarat' ? dealers1 : dealers2;
    for (let offset = 0; offset <= 2; offset++) {
      const numVisits = 15 + Math.floor(Math.random() * 20);
      for (let v = 0; v < numVisits; v++) {
        const dealer = myDealers[Math.floor(Math.random() * myDealers.length)];
        const vDate = randomDate(offset);
        const month = vDate.getMonth() + 1;
        const year = vDate.getFullYear();
        await prisma.visit.create({
          data: {
            visitorId: sm.id,
            visitorRole: 'SALESMAN',
            dealerId: dealer.id,
            visitDate: vDate,
            visitTime: `${9 + Math.floor(Math.random() * 8)}:${Math.random() > 0.5 ? '00' : '30'}`,
            remarks: remarksPool[Math.floor(Math.random() * remarksPool.length)],
            purpose: purposes[Math.floor(Math.random() * purposes.length)],
            status: 'COMPLETED',
            outcome: 'Visit completed successfully. Dealer engagement positive.',
            nextAction: 'Follow up next week regarding order placement.',
            month,
            year,
            checkInLat: 21.1702 + (Math.random() - 0.5) * 2,
            checkInLng: 72.8311 + (Math.random() - 0.5) * 2,
          },
        });
        visitCount++;
      }
    }
  }

  // BM Visits
  for (const bm of [bm1, bm2]) {
    const myDealers = bm.id === bm1.id ? dealers1 : dealers2;
    for (let offset = 0; offset <= 2; offset++) {
      for (let v = 0; v < 8; v++) {
        const dealer = myDealers[Math.floor(Math.random() * myDealers.length)];
        const vDate = randomDate(offset);
        await prisma.visit.create({
          data: {
            visitorId: bm.id,
            visitorRole: 'BM',
            dealerId: dealer.id,
            visitDate: vDate,
            visitTime: `${9 + Math.floor(Math.random() * 8)}:00`,
            remarks: 'BM review visit. Checked dealer satisfaction and market share.',
            purpose: 'RELATIONSHIP_VISIT',
            status: 'COMPLETED',
            outcome: 'Dealer meeting successful. Addressed key concerns.',
            nextAction: 'Monthly review scheduled.',
            month: vDate.getMonth() + 1,
            year: vDate.getFullYear(),
            checkInLat: 21.1702 + (Math.random() - 0.5) * 2,
            checkInLng: 72.8311 + (Math.random() - 0.5) * 2,
          },
        });
        visitCount++;
      }
    }
  }

  // Notifications
  for (const sm of allSalesmen) {
    await prisma.notification.create({
      data: {
        userId: sm.id,
        title: 'Monthly Target Set',
        message: `Your visit target for ${new Date().toLocaleString('default', { month: 'long' })} has been set. Check your targets page.`,
        type: 'TARGET_SET',
      },
    });
  }

  console.log(`✅ Seeding complete!`);
  console.log(`   Users: 1 Admin, 2 BMs, 10 Salesmen`);
  console.log(`   Dealers: 20`);
  console.log(`   Visits: ${visitCount}+`);
  console.log(`\n📋 Login Credentials:`);
  console.log(`   Admin:    admin@company.com / Admin@1234`);
  console.log(`   BM 1:     bm1@company.com   / BM@1234`);
  console.log(`   BM 2:     bm2@company.com   / BM@1234`);
  console.log(`   Salesmen: salesman1@company.com to salesman10@company.com / Sales@1234`);
}

main().catch(console.error).finally(() => prisma.$disconnect());
