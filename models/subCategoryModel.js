const mongoose = require('mongoose');

const serviceItemSchema = new mongoose.Schema({
    serviceName: {
        type: String,
        required: true
    },
    pricePerPiece: {
        type: Number,
        required: true
    },
    description: {
        type: String
    },
    estimatedDeliveryTime: {
        type: String,
        required: true
    }
}, { timestamps: true });

const subCategorySchema = new mongoose.Schema({
    category: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'ServiceCategory',
        required: true
    },
    subCategoryName: {
        type: String,
        required: true,
        unique: true
    },
    profileImage: String,
    description: {
        type: String,
        required: true
    },

    services: [serviceItemSchema]

}, { timestamps: true });

module.exports = mongoose.model('Subcategory', subCategorySchema);
