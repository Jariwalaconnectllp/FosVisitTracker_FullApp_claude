const router = require('express').Router();
const {
  getSalesmen, getSalesman, createSalesman, updateSalesman, toggleSalesman,
  getBMs, getBM, updateBM, toggleBM, createBM,
  getBHs, getBH, createBH, updateBH, toggleBH, getBHDashboard,
} = require('../controllers/salesmen.controller');
const { protect, requireRole } = require('../middleware/auth.middleware');

router.use(protect);

// Salesman routes
router.get('/', getSalesmen);
router.post('/', requireRole('BM', 'BH', 'ADMIN'), createSalesman);
router.get('/:id', getSalesman);
router.patch('/:id', requireRole('BM', 'BH', 'ADMIN'), updateSalesman);
router.patch('/:id/toggle', requireRole('BM', 'BH', 'ADMIN'), toggleSalesman);

// BM routes
router.get('/bms/list', requireRole('BH', 'ADMIN'), getBMs);
router.post('/bms/create', requireRole('BH', 'ADMIN'), createBM);
router.get('/bms/:id', requireRole('BH', 'ADMIN'), getBM);
router.patch('/bms/:id', requireRole('BH', 'ADMIN'), updateBM);
router.patch('/bms/:id/toggle', requireRole('BH', 'ADMIN'), toggleBM);

// BH routes
router.get('/bhs/dashboard', requireRole('BH'), getBHDashboard);
router.get('/bhs/list', requireRole('ADMIN'), getBHs);
router.post('/bhs/create', requireRole('ADMIN'), createBH);
router.get('/bhs/:id', requireRole('ADMIN'), getBH);
router.patch('/bhs/:id', requireRole('ADMIN'), updateBH);
router.patch('/bhs/:id/toggle', requireRole('ADMIN'), toggleBH);

module.exports = router;
