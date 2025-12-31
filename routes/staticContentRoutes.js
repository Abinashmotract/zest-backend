const express = require('express');
const router = express.Router();
const verifyToken = require("../middleware/verifyAuthToken");
const {
    getStaticContent,
    upsertStaticContent
} = require('../controllers/staticContentController');

router.post('/upsert', verifyToken(['admin']), upsertStaticContent);
router.get('/get/:section', getStaticContent);
// verifyToken(['admin', 'user','employee']),
module.exports = router;
