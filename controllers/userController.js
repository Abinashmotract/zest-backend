const mongoose = require("mongoose");
const User = require("../models/userModel");

exports.getUserProfile = async (req, res) => {
  try {
    const { userId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ message: "Invalid user ID format" });
    }

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const safeUser = user.toObject();
    delete safeUser.password;
    delete safeUser.refreshToken;

    res.status(200).json({
      message: "User profile retrieved successfully",
      user: safeUser,
    });
  } catch (err) {
    res.status(500).json({ message: "Server Error" });
  }
};

exports.getAllUsers = async (req, res) => {
  try {
    const { search, isVerified } = req.query;
    const filter = {};

    if (search) {
      filter.$or = [
        { fullName: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
        { phoneNumber: { $regex: search, $options: "i" } },
      ];
    }

    if (typeof isVerified !== "undefined") {
      filter.isVerified = isVerified === "true";
    }

    const users = await User.find(filter)
      .select("-password -refreshToken -emailOtp -phoneOtp -emailOtpExpiresAt -phoneOtpExpiresAt")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      message: "User profiles retrieved successfully",
      total: users.length,
      users,
    });
  } catch (err) {
    console.error("Error fetching users:", err);
    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

