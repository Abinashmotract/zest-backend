const express = require('express');
const router = express.Router();
const auth = require('../controllers/authController');
const upload = require('../middleware/upload');
const verifyToken = require('../middleware/verifyAuthToken');

router.post('/register', upload.single('profileImage'), auth.register);
router.post('/verify-otp', auth.verifyOtp);
router.post('/resend-otp', auth.resendOtp);
router.post('/login', auth.login);
router.put('/editProfile/:userId', upload.single('profileImage'), verifyToken(['user']), auth.updateProfile);
router.put('/updateStatus/:userId', verifyToken(['admin']), auth.updateStatus);
router.put('/updateUserPassword/:userId', verifyToken(['user']), auth.updateUserPassword);
router.post('/forgotPassword', verifyToken(['user']), auth.forgotPassword);
router.post('/resetPassword', verifyToken(['user']), auth.resetPassword);
router.post('/logout', verifyToken(['user','employee','admin']), auth.logout)

module.exports = router;
