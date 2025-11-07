
const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
    },
    phoneNumber: {
      type: String,
      required: true,
      unique: true,
    },
    profileImage: {
      type: String,
    },
    password: {
      type: String,
      required: true,
    },
    userStatus: {
      type: String,
      enum: ['active', 'inactive'],
      default: 'active',
    },

    emailOtp: String,
    phoneOtp: String,
    emailOtpExpiresAt: Date,
    phoneOtpExpiresAt: Date,
    isEmailVerified: {
      type: Boolean,
      default: false,
    },
    isPhoneVerified: {
      type: Boolean,
      default: false,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },

    refreshToken: String,
    accessToken: String,
    passwordResetOtp: String,
    passwordResetOtpExpires: Date,
  },

  { timestamps: true }
);

const User = mongoose.model('User', userSchema);
module.exports = User;
