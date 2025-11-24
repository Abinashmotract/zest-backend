const express = require("express");
const router = express.Router();
const { createOfflineOrder } = require("../controllers/adminOrderController");
const verifyToken = require("../middleware/verifyAuthToken");

router.post("/offline-order",verifyToken(['admin']),createOfflineOrder);

module.exports = router;
