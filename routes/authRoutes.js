const express = require('express');
const router = express.Router();
const auth = require('../controllers/authController');
const verifyToken = require('../middleware/verifyAuthToken');
const { upload, uploadToS3 } = require('../middleware/upload');


router.post('/register', upload.single('profileImage'), uploadToS3, auth.register);
router.post('/verify-otp', auth.verifyOtp);
router.post('/resend-otp', auth.resendOtp);
router.post('/login', auth.login);
router.post('/google-login', auth.googleLogin);
router.put('/editProfile/:userId', upload.single('profileImage'), uploadToS3, verifyToken(['user']), auth.updateProfile);
router.put('/updateStatus/:userId', verifyToken(['admin']), auth.updateStatus);
router.put('/updateUserPassword/:userId', verifyToken(['user']), auth.updateUserPassword);
router.post('/forgotPassword', auth.forgotPassword);
router.post('/resetPassword',auth.resetPassword);
router.post('/logout', verifyToken(['user','employee','admin']), auth.logout)
router.post('/refresh-token', auth.refreshAccessToken);

module.exports = router;
