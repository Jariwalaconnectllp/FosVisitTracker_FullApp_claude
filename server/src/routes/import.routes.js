const router = require('express').Router();
const multer = require('multer');
const { importDealers, importSalesmen, dealerTemplate, salesmanTemplate } = require('../controllers/import.controller');
const { protect, requireRole } = require('../middleware/auth.middleware');

// Use memory storage (no disk needed) for import files
const memStorage = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

router.use(protect);
router.get('/template/dealers', dealerTemplate);
router.get('/template/salesmen', salesmanTemplate);
router.post('/dealers', requireRole('BM', 'ADMIN'), memStorage.single('file'), importDealers);
router.post('/salesmen', requireRole('BM', 'ADMIN'), memStorage.single('file'), importSalesmen);

module.exports = router;
