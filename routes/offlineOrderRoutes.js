const express = require("express");
const router = express.Router();
const { createOfflineOrder,getAllServices } = require("../controllers/adminOrderController");
const verifyToken = require("../middleware/verifyAuthToken");

router.post("/offline-order",verifyToken(['admin']),createOfflineOrder);
router.get("/all-services", getAllServices);

module.exports = router;
