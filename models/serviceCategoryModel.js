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
}, { timestamps: true });
module.exports = mongoose.model('ServiceCategory', serviceCategorySchema);
