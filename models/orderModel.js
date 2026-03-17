const mongoose = require("mongoose");

const orderItemSchema = new mongoose.Schema({
  subCategoryId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Subcategory",
    required: true
  },

  serviceId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true
  },

  serviceName: {
    type: String,
    required: true
  },

  pricePerPiece: {
    type: Number,
    required: true
  },

  quantity: {
    type: Number,
    required: true
  },

  totalPrice: {
    type: Number,
    required: true
  },

  estimatedDeliveryTime: {
    type: String
  }
});


const orderSchema = new mongoose.Schema({

  userId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },

  items: [orderItemSchema],

  totalAmount: { 
    type: Number, 
    required: true 
  },

  discountAmount: { 
    type: Number, 
    default: 0 
  },

  finalAmount: { 
    type: Number, 
    required: true 
  },

  appliedCoupon: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Coupon",
    default: null
  },

  adminUpdated: { type: Boolean, default: false },

  priceHistory: [
    {
      previousAmount: Number,
      updatedAmount: Number,
      updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      updatedAt: { type: Date, default: Date.now }
    }
  ],
  orderStatus: {
    type: String,
    enum: [
      'pickup-scheduled',
      'picked-up',
      'in-process',
      'out-for-delivery',
      'delivered',
      'cancelled'
    ],
    default: 'pickup-scheduled'
  },

  // pickupAddress: { type: mongoose.Schema.Types.ObjectId, ref: 'Address' },
  // deliveryAddress: { type: mongoose.Schema.Types.ObjectId, ref: 'Address' },
  pickupAddressId: { 
  type: mongoose.Schema.Types.ObjectId, 
  ref: 'Address' 
},

deliveryAddressId: { 
  type: mongoose.Schema.Types.ObjectId, 
  ref: 'Address' 
},

pickupAddress: {
  addressType: String,
  currentAddress: {
    type: { type: String },
    coordinates: [Number],
  },
  zipCode: String,
  houseNumber: String,
  streetName: String,
  area: String,
  landmark: String,
  city: String,
  state: String,
},

deliveryAddress: {
  addressType: String,
  currentAddress: {
    type: { type: String },
    coordinates: [Number],
  },
  zipCode: String,
  houseNumber: String,
  streetName: String,
  area: String,
  landmark: String,
  city: String,
  state: String,
},
  scheduledPickupDate: { type: Date },
  scheduledPickupTimeSlot: { type: String },

 paymentMethod: { 
  type: String, 
  enum: ['cash-on-delivery', 'prepaid'], 
  default: 'cash-on-delivery' 
},

  paymentStatus: { 
    type: String, 
    enum: ['pending', 'partial', 'paid'], 
    default: 'pending' 
  },

  isPaidAt: { 
    type: String, 
    enum: ['pickup', 'delivery', null], 
    default: null 
  },

  pickupEmployee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee' },
  deliveryEmployee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee' },
  pickupTaskId: { type: mongoose.Schema.Types.ObjectId, ref: 'Task' },
  deliveryTaskId: { type: mongoose.Schema.Types.ObjectId, ref: 'Task' }

}, { timestamps: true });

module.exports = mongoose.model("Order", orderSchema);
