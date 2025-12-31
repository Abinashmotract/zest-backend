const mongoose = require('mongoose');

const cartSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    selectedCategories: [
        {
            categoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'ServiceCategory', required: true },
            quantity: { type: Number, required: true, default: 1 },
        },
    ],

    appliedCoupon: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Coupon",
        default: null
    },
    discountAmount: {
        type: Number,
        default: 0
    }
});

module.exports = mongoose.model('Cart', cartSchema);