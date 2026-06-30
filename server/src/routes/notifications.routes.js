const router = require('express').Router();
const { getNotifications, markRead, markAllRead } = require('../controllers/notifications.controller');
const { protect } = require('../middleware/auth.middleware');
router.use(protect);
router.get('/', getNotifications);
router.patch('/:id/read', markRead);
router.patch('/read-all', markAllRead);
module.exports = router;
