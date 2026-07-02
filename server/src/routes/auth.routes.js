const router = require('express').Router();
const { login, getMe, changePassword, adminResetPassword } = require('../controllers/auth.controller');
const { protect } = require('../middleware/auth.middleware');
router.post('/login', login);
router.get('/me', protect, getMe);
router.post('/change-password', protect, changePassword);
router.post('/admin-reset-password', protect, adminResetPassword);
module.exports = router;
