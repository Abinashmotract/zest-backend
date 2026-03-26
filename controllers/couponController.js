const Coupon = require("../models/couponModel");
const Cart = require("../models/cartModel")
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
    const { couponCode } = req.body;
    const userId = req.user._id;

    const coupon = await Coupon.findOne({ couponCode: couponCode.toUpperCase() });
    if (!coupon) {
      return res.status(404).json({ message: "Invalid coupon code" });
    }

    const now = new Date();
    if (!coupon.isActive || coupon.validFrom > now || coupon.validTill < now) {
      return res.status(400).json({ message: "Coupon expired or inactive" });
    }

    // if (coupon.usedBy.includes(userId)) {
    //   return res.status(400).json({ message: "Coupon already used by you" });
    // }

    if (coupon.usageCount >= coupon.usageLimit) {
      return res.status(400).json({ message: "Coupon usage limit exceeded" });
    }

    const cart = await Cart.findOne({ userId })
      .populate("items.subCategoryId", "services");

    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ message: "Cart is empty" });
    }

    let totalAmount = 0;

    cart.items.forEach(item => {
      const service = item.subCategoryId.services.id(item.serviceId);
      if (service) {
        totalAmount += service.pricePerPiece * item.quantity;
      }
    });

    const discountAmount = (totalAmount * coupon.percentageOff) / 100;

    cart.appliedCoupon = coupon._id;
    cart.discountAmount = discountAmount;
    await cart.save();

    res.json({
      message: "Coupon applied successfully",
      totalAmount,
      discountAmount,
      finalAmount: totalAmount - discountAmount
    });

  } catch (error) {
    console.error("Apply Coupon Error:", error);
    res.status(500).json({ message: error.message });
  }
};

exports.getAvailableCoupons = async (req, res) => {
  try {
    // const userId = req.user._id;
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