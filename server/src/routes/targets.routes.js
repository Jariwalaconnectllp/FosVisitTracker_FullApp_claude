const router = require('express').Router();
const { getMyTargets, getTeamTargets, setTarget, setBulkTargets } = require('../controllers/targets.controller');
const { protect, requireRole } = require('../middleware/auth.middleware');
router.use(protect);
router.get('/my', getMyTargets);
router.get('/team', requireRole('BM', 'ADMIN'), getTeamTargets);
router.post('/', requireRole('BM', 'ADMIN'), setTarget);
router.post('/bulk', requireRole('BM', 'ADMIN'), setBulkTargets);
module.exports = router;
