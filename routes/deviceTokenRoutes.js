const express = require('express');
const { createDeviceToken} = require('../controllers/deviceTokenController');
const verifyToken = require("../middleware/verifyAuthToken");
const router = express.Router();

router.post('/save-token', verifyToken(['user','employee']), createDeviceToken);

module.exports = router;