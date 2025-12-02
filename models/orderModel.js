const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  items: [
    {
      categoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'ServiceCategory', required: true },
      quantity: { type: Number, required: true },
      pricePerPiece: { type: Number, required: true },
      totalPrice: { type: Number, required: true },
    },
  ],


  totalAmount: { type: Number, required: true },

  finalAmount: { type: Number, default: null },
  adminUpdated: { type: Boolean, default: false },
  priceHistory: [
    {
      previousAmount: Number,
      updatedAmount: Number,
      updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' },
      updatedAt: { type: Date, default: Date.now },
    },
  ],


  orderStatus: {
    type: String,
    enum: ['pickup-scheduled', 'picked-up', 'in-process', 'out-for-delivery', 'delivered', 'cancelled'],
    default: 'pickup-scheduled',
  },


  pickupAddress: { type: mongoose.Schema.Types.ObjectId, ref: 'Address' },
  deliveryAddress: { type: mongoose.Schema.Types.ObjectId, ref: 'Address' },
  scheduledPickupDate: { type: Date },
  scheduledPickupTimeSlot: { type: String },


  paymentMethod: { type: String, enum: ['cash-on-delivery', 'credit-card', 'debit-card', 'net-banking', 'wallet'], default: 'cash-on-delivery' },
  paymentStatus: { type: String, enum: ['pending', 'partial', 'paid'], default: 'pending' },


  pickupEmployee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee' },
  deliveryEmployee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee' },
  pickupTaskId: { type: mongoose.Schema.Types.ObjectId, ref: 'Task' },
  deliveryTaskId: { type: mongoose.Schema.Types.ObjectId, ref: 'Task' },

  isPaidAt: { type: String, enum: ['pickup', 'delivery', null], default: null },
}, { timestamps: true });

module.exports = mongoose.model("Order", orderSchema);
