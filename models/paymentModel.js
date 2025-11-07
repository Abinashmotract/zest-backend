const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
    },
    orderId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Order',
    },
    amount: {
        type: Number,
        required: true,
    },
    paymentMethod: {
        type: String,
        enum: ['credit-card', 'debit-card', 'net-banking', 'wallet', 'cash-on-delivery'],
    },
    paymentStatus: {
        type: String,
        enum: ['pending', 'completed', 'failed', 'refunded'],
        default: 'pending',
    },
    invoiceUrl: {
        type: String,
    },
    invoiceNumber: { type: String, unique: false, sparse: true },
    transactionId: {
        type: String,
        unique: false,
    },
}, { timestamps: true });

module.exports = mongoose.model('Payment', paymentSchema);