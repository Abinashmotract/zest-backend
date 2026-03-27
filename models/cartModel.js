const mongoose = require('mongoose');

const cartSchema = new mongoose.Schema({
  userId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: false   
  },

  guestSessionId: {
    type: String,
    required: false  
  },

  items: [
    {
      subCategoryId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Subcategory',
        required: true
      },
      serviceId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true
      },
      quantity: { 
        type: Number, 
        default: 1 
      }
    }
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

}, { timestamps: true });

module.exports = mongoose.model('Cart', cartSchema);
