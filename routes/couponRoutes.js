const express = require("express");
const router = express.Router();
const couponController = require("../controllers/couponController");
const verifyToken = require("../middleware/verifyAuthToken");

router.post("/create",verifyToken(['admin']), couponController.createCoupon);
router.put("/update/:couponId",verifyToken(['admin']), couponController.updateCoupon);
router.delete("/delete/:couponId",verifyToken(['admin']), couponController.deleteCoupon);
router.get("/getAll", verifyToken(['admin']), couponController.getAllCoupons);

router.post("/apply", verifyToken(['user']),couponController.applyCoupon);
router.get("/available",verifyToken(['user']), couponController.getAvailableCoupons);

module.exports = router;
