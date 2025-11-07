const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const User = require("../models/userModel");
const Address = require("../models/addressModel");
const generateOTP = require("../utils/generateOTP");
const sendEmail = require("../utils/sendEmail");
const sendSMS = require("../utils/sendSMS");
const crypto = require("crypto");

exports.register = async (req, res) => {
  try {
    const {
      fullName,
      email,
      phoneNumber,
      password,
      city,
      state,
      zipCode,
      houseNumber,
      streetName,
      area,
      landmark,
      longitude,
      latitude,
      addressType, 
    } = req.body;

    if (!/^[A-Za-z\s]+$/.test(fullName) || fullName.length > 30) {
      return res.status(400).json({
        message:
          "Full name must contain only letters/spaces and be under 30 characters.",
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ message: "Invalid email format." });
    }

    const phoneRegex = /^[0-9]{10}$/;
    if (!phoneRegex.test(phoneNumber)) {
      return res
        .status(400)
        .json({ message: "Phone number must be exactly 10 digits." });
    }

    const passwordRegex =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    if (!passwordRegex.test(password)) {
      return res.status(400).json({
        message:
          "Password must be at least 8 characters long and include uppercase, lowercase, number, and special character.",
      });
    }

    const existing = await User.findOne({
      $or: [{ email }, { phoneNumber }],
    });
    if (existing) {
      return res.status(400).json({
        message: "User already exists with this email or phone number.",
      });
    }

    const parsedLongitude = parseFloat(longitude);
    const parsedLatitude = parseFloat(latitude);
    if (isNaN(parsedLongitude) || isNaN(parsedLatitude)) {
      return res.status(400).json({ message: "Invalid coordinates provided." });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const emailOtp = generateOTP();
    const phoneOtp = generateOTP();
    const expiry = new Date(Date.now() + 15 * 60 * 1000);

    let profileImage = null;
    if (req.file) {
      const protocol = req.protocol;
      const host = req.get("host");
      profileImage = `${protocol}://${host}/uploads/${req.file.filename}`;
    }

    const user = await User.create({
      fullName,
      email,
      phoneNumber,
      password: hashedPassword,
      profileImage,
      emailOtp,
      phoneOtp,
      emailOtpExpiresAt: expiry,
      phoneOtpExpiresAt: expiry,
    });

    await Address.create({
      userId: user._id,
      addressType: addressType || "Home", 
      currentAddress: {
        type: "Point",
        coordinates: [parsedLongitude, parsedLatitude],
      },
      zipCode,
      houseNumber,
      streetName,
      area,
      landmark,
      city,
      state,
      isDefault: true,
    });

    await sendEmail(email, "Email Verification", `Your email OTP is ${emailOtp}`);
    await sendSMS(phoneNumber, `Your mobile OTP is ${phoneOtp}`);

    res.status(201).json({
      message: "User registered successfully. OTPs sent to email and mobile.",
      userId: user._id,
    });
  } catch (err) {
    console.error("Register Error:", err);
    res.status(500).json({ message: "Server Error" });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const { userId } = req.params; 
    const { fullName } = req.body;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        statusCode: 404,
        message: "User not found",
      });
    }

    if (fullName) {
      if (!/^[A-Za-z\s]+$/.test(fullName) || fullName.length > 30) {
        return res.status(400).json({
          success: false,
          statusCode: 400,
          message:
            "Full name must contain only letters/spaces and be under 30 characters.",
        });
      }
      user.fullName = fullName.trim();
    }

    if (req.file) {
      const protocol = req.protocol;
      const host = req.get("host");
      user.profileImage = `${protocol}://${host}/uploads/${req.file.filename}`;
    }

    await user.save();

    res.status(200).json({
      success: true,
      statusCode: 200,
      message: "Profile updated successfully",
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        phoneNumber: user.phoneNumber,
        profileImage: user.profileImage,
      },
    });
  } catch (err) {
    console.error("Update Profile Error:", err);
    res.status(500).json({
      success: false,
      statusCode: 500,
      message: "Internal server error while updating profile",
    });
  }
};

exports.updateStatus = async (req, res) => {
  try {
    const { userId } = req.params;
    const { userStatus } = req.body;
    if (!['active', 'inactive'].includes(userStatus)) {
      return res.status(400).json({ message: "Invalid user status" });
    }
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    user.userStatus = userStatus;
    await user.save();
    res.status(200).json({ message: "User status updated successfully" });
  } catch (err) {
    console.error("Update Status Error:", err);
    res.status(500).json({ message: "Server Error" });
  }
};

exports.verifyOtp = async (req, res) => {
  try {
    const { email, phoneNumber, otp } = req.body;

    if (!otp || (!email && !phoneNumber)) {
      return res.status(400).json({ message: 'Provide at least one of email or phoneNumber, and an OTP.' });
    }

    let user;

    if (email) {
      user = await User.findOne({ email });
    } else if (phoneNumber) {
      user = await User.findOne({ phoneNumber });
    }

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const now = new Date();
    let verifiedFields = [];

    if (email && user.emailOtp) {
      if (user.emailOtpExpiresAt < now)
        return res.status(400).json({ message: 'Email OTP expired' });

      if (user.emailOtp !== otp)
        return res.status(400).json({ message: 'Invalid Email OTP' });

      user.isEmailVerified = true;
      user.emailOtp = undefined;
      user.emailOtpExpiresAt = undefined;
      verifiedFields.push('email');
    }

    if (phoneNumber && user.phoneOtp) {
      if (user.phoneOtpExpiresAt < now)
        return res.status(400).json({ message: 'Phone OTP expired' });

      if (user.phoneOtp !== otp)
        return res.status(400).json({ message: 'Invalid Phone OTP' });

      user.isPhoneVerified = true;
      user.phoneOtp = undefined;
      user.phoneOtpExpiresAt = undefined;
      verifiedFields.push('phone');
    }

    if (user.isEmailVerified && user.isPhoneVerified) {
      user.isVerified = true;
    }

    await user.save();

    return res.status(200).json({
      message: `${verifiedFields.join(' & ').toUpperCase()} verified successfully`,
      isVerified: user.isVerified,
    });
  } catch (err) {
    console.error('Verify OTP Error:', err);
    res.status(500).json({ message: 'Server Error' });
  }
};


exports.resendOtp = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: "Email is required" });
    }

    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: "User not found" });

    if (user.isVerified) {
      return res.status(200).json({ message: "You are already verified" });
    }

    const otp = generateOTP();
    const expiry = new Date(Date.now() + 15 * 60 * 1000);

    let sentTo = [];

    if (!user.isEmailVerified) {
      const emailOtp = generateOTP();
      user.emailOtp = emailOtp;
      user.emailOtpExpiresAt = expiry;
      await sendEmail(user.email, "Email Verification OTP", `Your OTP is ${emailOtp}`);
      sentTo.push("email");
    }

    if (!user.isPhoneVerified && user.phoneNumber) {
      const phoneOtp = generateOTP();
      user.phoneOtp = phoneOtp;
      user.phoneOtpExpiresAt = expiry;
      await sendSMS(user.phoneNumber, `Your OTP is ${phoneOtp}`);
      sentTo.push("phone");
    }

    if (sentTo.length === 0) {
      user.isVerified = true;
      await user.save();
      return res.status(200).json({ message: "User already verified" });
    }

    await user.save();

    const message =
      sentTo.length === 2
        ? "Email and Phone OTPs resent successfully"
        : `${sentTo[0].charAt(0).toUpperCase() + sentTo[0].slice(1)} OTP resent successfully`;

    res.status(200).json({ message });
  } catch (err) {
    console.error("Resend OTP Error:", err);
    res.status(500).json({ message: "Server Error" });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: 'User not found' });

    if (user.userStatus === 'inactive') {
      return res.status(403).json({ message: 'Account is inactive. Contact support.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(401).json({ message: 'Invalid credentials' });

    if (!user.isVerified) {
      let pending = [];

      const expiry = new Date(Date.now() + 15 * 60 * 1000);

      if (!user.isEmailVerified) {
        const emailOtp = generateOTP();
        user.emailOtp = emailOtp;
        user.emailOtpExpiresAt = expiry;
        await sendEmail(user.email, 'Email Verification OTP', `Your OTP is ${emailOtp}`);
        pending.push('email');
      }

      if (!user.isPhoneVerified) {
        const phoneOtp = generateOTP();
        user.phoneOtp = phoneOtp;
        user.phoneOtpExpiresAt = expiry;
        await sendSMS(user.phoneNumber, `Your OTP is ${phoneOtp}`);
        pending.push('phone');
      }

      await user.save();

      return res.status(403).json({
        message: `Account not verified. OTP sent to: ${pending.join(' & ')}`,
        pendingVerification: pending,
      });
    }

    const accessToken = jwt.sign(
      { userId: user._id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    const refreshToken = jwt.sign(
      { userId: user._id },
      process.env.JWT_REFRESH_SECRET,
      { expiresIn: '30d' }
    );

    user.refreshToken = refreshToken;
    await user.save();

    res.status(200).json({
      message: 'Login successful',
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        phoneNumber: user.phoneNumber,
        isVerified: user.isVerified,
        profileImage: user.profileImage,
      },
      accessToken,
      refreshToken,
    });
  } catch (err) {
    console.error('Login Error:', err);
    res.status(500).json({ message: 'Server Error' });
  }
};



exports.updateUserPassword = async (req, res) => {
  try {
    const { userId } = req.params;
    const { oldPassword, newPassword } = req.body;

    if (!oldPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        statusCode: 400,
        message: "Old and new passwords are required",
      });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        statusCode: 404,
        message: "User not found",
      });
    }

    const isMatch = await bcrypt.compare(oldPassword, user.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        statusCode: 401,
        message: "Old password is incorrect",
      });
    }

    const passwordRegex =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    if (!passwordRegex.test(newPassword)) {
      return res.status(400).json({
        success: false,
        statusCode: 400,
        message:
          "Password must be at least 8 characters long, include uppercase, lowercase, number, and special character",
      });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();

    res.status(200).json({
      success: true,
      statusCode: 200,
      message: "Password updated successfully",
    });
  } catch (err) {
    console.error("Update Password Error:", err);
    res.status(500).json({
      success: false,
      statusCode: 500,
      message: "Server error while updating password",
    });
  }
};

exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        statusCode: 400,
        message: "Email is required",
      });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({
        success: false,
        statusCode: 404,
        message: "No user found with this email",
      });
    }

    const otp = generateOTP(); // e.g., 6-digit OTP
    const expiry = new Date(Date.now() + 15 * 60 * 1000); // 15 min expiry

    user.passwordResetOtp = otp;
    user.passwordResetOtpExpires = expiry;
    await user.save();

    await sendEmail(
      email,
      "Password Reset OTP - Zest Dry Cleaners",
      `
        <h2>Password Reset Request</h2>
        <p>Hello ${user.fullName || "User"},</p>
        <p>Your OTP to reset your password is:</p>
        <h3 style="color:#886b1bff;">${otp}</h3>
        <p>This OTP will expire in 15 minutes.</p>
        <p>If you didn’t request this, please ignore this email.</p>
      `
    );

    res.status(200).json({
      success: true,
      statusCode: 200,
      message: "Password reset OTP sent to your email successfully",
    });
  } catch (err) {
    console.error("Forgot Password Error:", err);
    res.status(500).json({
      success: false,
      statusCode: 500,
      message: "Server error while sending password reset OTP",
    });
  }
};

exports.resetPassword = async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;

    if (!email || !otp || !newPassword) {
      return res.status(400).json({
        success: false,
        statusCode: 400,
        message: "Email, OTP, and new password are required",
      });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({
        success: false,
        statusCode: 404,
        message: "User not found",
      });
    }

    if (
      !user.passwordResetOtp ||
      user.passwordResetOtpExpires < Date.now() ||
      user.passwordResetOtp !== otp
    ) {
      return res.status(400).json({
        success: false,
        statusCode: 400,
        message: "Invalid or expired OTP",
      });
    }

    const passwordRegex =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    if (!passwordRegex.test(newPassword)) {
      return res.status(400).json({
        success: false,
        statusCode: 400,
        message:
          "Password must be at least 8 characters long and include uppercase, lowercase, number, and special character",
      });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    user.passwordResetOtp = undefined;
    user.passwordResetOtpExpires = undefined;

    await user.save();

    res.status(200).json({
      success: true,
      statusCode: 200,
      message: "Password reset successfully. You can now log in.",
    });
  } catch (err) {
    console.error("Reset Password Error:", err);
    res.status(500).json({
      success: false,
      statusCode: 500,
      message: "Server error while resetting password",
    });
  }
};


