const router = require('express').Router();
const multer = require('multer');
const {
  importDealers, importSalesmen, importBMs,
  dealerTemplate, salesmanTemplate, bmTemplate,
} = require('../controllers/import.controller');
const { protect, requireRole } = require('../middleware/auth.middleware');

const mem = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

router.use(protect);
router.get('/template/dealers', dealerTemplate);
router.get('/template/salesmen', salesmanTemplate);
router.get('/template/bms', bmTemplate);
router.post('/dealers', requireRole('BM', 'BH', 'ADMIN'), mem.single('file'), importDealers);
router.post('/salesmen', requireRole('BM', 'BH', 'ADMIN'), mem.single('file'), importSalesmen);
router.post('/bms', requireRole('ADMIN'), mem.single('file'), importBMs);

module.exports = router;
