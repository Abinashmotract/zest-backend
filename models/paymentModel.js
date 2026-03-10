const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
    amount: { type: Number, required: true },
    paidAmount: { type: Number, default: 0 },
    dueAmount: { type: Number, default: 0 },
    isPartial: { type: Boolean, default: false },
    paymentMethod: { type: String, enum: ['credit-card', 'debit-card', 'net-banking', 'wallet', 'cash-on-delivery'] },
    paymentStatus: { type: String, enum: ['pending', 'completed', 'failed', 'refunded','partial'], default: 'pending' },
    invoiceUrl: { type: String },
    invoiceNumber: { type: String, unique: false, sparse: true },
    transactionId: { type: String, unique: false },
   stripeSessionId: {
  type: String
},

stripePaymentIntentId: {
  type: String
},
    payments: [
        {
            paid: Number,
            paymentMethod: String,
            paymentStatus: String,
            paidAt: { type: Date, default: Date.now },
            transactionId: String,
            note: String,
        }
    ],
}, { timestamps: true });

module.exports = mongoose.model('Payment', paymentSchema);