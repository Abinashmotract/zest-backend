const Coupon = require("../models/couponModel");
const mongoose = require("mongoose");

exports.createCoupon = async (req, res) => {
  try {
    const {
      title,
      couponCode,
      percentageOff,
      validFrom,
      validTill,
      usageLimit
    } = req.body;

    const existingCoupon = await Coupon.findOne({ couponCode });
    if (existingCoupon) {
      return res.status(400).json({ message: "Coupon code already exists" });
    }

    const coupon = await Coupon.create({
      title,
      couponCode,
      percentageOff,
      validFrom,
      validTill,
      usageLimit
    });

    res.status(201).json({
      message: "Coupon created successfully",
      coupon
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateCoupon = async (req, res) => {
  try {
    const { couponId } = req.params;

    const coupon = await Coupon.findById(couponId);
    if (!coupon) {
      return res.status(404).json({ message: "Coupon not found" });
    }

    Object.assign(coupon, req.body);
    await coupon.save();

    res.json({
      message: "Coupon updated successfully",
      coupon
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deleteCoupon = async (req, res) => {
  try {
    const { couponId } = req.params;

    const coupon = await Coupon.findById(couponId);
    if (!coupon) {
      return res.status(404).json({ message: "Coupon not found" });
    }

    await coupon.deleteOne();

    res.json({ message: "Coupon Deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};


exports.getAllCoupons = async (req, res) => {
  try {
    const coupons = await Coupon.find()
      .populate({
        path: "usedBy",
        select: "fullName email"
      })
      .sort({ createdAt: -1 });

    res.json({ coupons });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.applyCoupon = async (req, res) => {
  try {
    const { couponCode, price } = req.body;
    const userId = req.user._id; 

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ message: "Invalid user" });
    }

    if (!price || price <= 0) {
      return res.status(400).json({ message: "Valid price is required" });
    }

    const coupon = await Coupon.findOne({ couponCode });

    if (!coupon) {
      return res.status(404).json({ message: "Invalid coupon code" });
    }

    const now = new Date();

    if (
      !coupon.isActive ||
      coupon.validFrom > now ||
      coupon.validTill < now
    ) {
      return res.status(400).json({ message: "Coupon is expired or inactive" });
    }

    if (coupon.usageCount >= coupon.usageLimit) {
      return res.status(400).json({ message: "Coupon usage limit exceeded" });
    }

    if (coupon.usedBy.includes(userId)) {
      return res.status(400).json({ message: "Coupon already used by you" });
    }

    const discountAmount = (price * coupon.percentageOff) / 100;
    const discountedPrice = Math.max(price - discountAmount, 0);

    coupon.usedBy.push(userId);
    coupon.usageCount += 1;
    await coupon.save();

    res.json({
      message: "Coupon applied successfully",
      originalPrice: price,
      discountPercentage: coupon.percentageOff,
      discountAmount,
      discountedPrice
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getAvailableCoupons = async (req, res) => {
  try {
    const userId = req.user._id;
    const now = new Date();

    const coupons = await Coupon.aggregate([
      {
        $match: {
          isActive: true,
          validFrom: { $lte: now },
          validTill: { $gte: now },
        }
      },
      {
        $match: {
          $expr: { $lt: ["$usageCount", "$usageLimit"] }
        }
      }
    ]);

    res.json({ coupons });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};