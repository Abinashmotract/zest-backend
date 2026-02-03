const express = require("express");
const router = express.Router();
const { createCloverCheckout } = require("../controllers/paymentController");
const verifyToken = require("../middleware/verifyAuthToken");

router.post("/createCheckout",createCloverCheckout);

module.exports = router;
