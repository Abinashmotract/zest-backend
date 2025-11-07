const mongoose = require('mongoose');

const employeeSchema = new mongoose.Schema({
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
    position: {
        type: String,
        required: true,
    },
    password: {
        type: String,
        required: true,
    },
    employeeStatus: {
        type: String,
        enum: ['active', 'inactive'],
        default: 'active',
    },
    refreshToken: String,
    accessToken: String,
    passwordResetOtp: String,
    passwordResetOtpExpires: Date,
}, { timestamps: true });
module.exports = mongoose.model('Employee', employeeSchema);