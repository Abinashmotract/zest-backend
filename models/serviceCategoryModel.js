const mongoose = require('mongoose');
const serviceCategorySchema = new mongoose.Schema({
    categoryName: {
        type: String,
        required: true,
        unique: true,
    },
    description: {
        type: String,
        required: true,
    },
    profileImage: {
        type: String,
    },
    pricePerPiece: {
        type: Number,
        required: true,
    },
    estimatedDeliveryTime: {
        type: String,
        required: true,
    },
}, { timestamps: true });
module.exports = mongoose.model('ServiceCategory', serviceCategorySchema);
