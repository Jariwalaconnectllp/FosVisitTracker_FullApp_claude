const router = require('express').Router();
const {
  getDealers, getDealer, getDealerVisits, createDealer, updateDealer,
  toggleDealer, assignBMToDealer, assignSalesmanToDealer, removeAssignment,
} = require('../controllers/dealers.controller');
const { protect, requireRole } = require('../middleware/auth.middleware');

router.use(protect);
router.get('/', getDealers);
router.post('/', requireRole('BM', 'BH', 'ADMIN'), createDealer);
router.get('/:id', getDealer);
router.patch('/:id', requireRole('BM', 'BH', 'ADMIN'), updateDealer);
router.patch('/:id/toggle', requireRole('BM', 'BH', 'ADMIN'), toggleDealer);
router.get('/:id/visits', getDealerVisits);
router.post('/:id/assign-bm', requireRole('BH', 'ADMIN'), assignBMToDealer);
router.post('/:id/assign-salesman', requireRole('BM', 'BH', 'ADMIN'), assignSalesmanToDealer);
router.delete('/:id/assignment', requireRole('BM', 'BH', 'ADMIN'), removeAssignment);
module.exports = router;
