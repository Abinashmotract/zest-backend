const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  items: [
    {
      categoryId: { type: mongoose.Schema.Types.ObjectId, ref: "ServiceCategory", required: true },
      quantity: { type: Number, required: true },
      pricePerPiece: { type: Number, required: true },
      totalPrice: { type: Number, required: true },
    },
  ],
  totalAmount: { type: Number, required: true },

  orderStatus: {
    type: String,
    enum: [
      "pickup-scheduled",
      "picked-up",
      "in-process",
      "out-for-delivery",
      "delivered",
      "cancelled",
    ],
    default: "pickup-scheduled",
  },

  pickupAddress: { type: mongoose.Schema.Types.ObjectId, ref: "Address", required: true },
  deliveryAddress: { type: mongoose.Schema.Types.ObjectId, ref: "Address", required: true },
  scheduledPickupDate: { type: Date, required: true },
  scheduledPickupTimeSlot: { type: String, required: true },

  paymentMethod: { type: String, enum: ["cash-on-delivery"], default: "cash-on-delivery" },
  paymentStatus: { type: String, enum: ["pending", "paid"], default: "pending" },

  pickupEmployee: { type: mongoose.Schema.Types.ObjectId, ref: "Employee" },
  deliveryEmployee: { type: mongoose.Schema.Types.ObjectId, ref: "Employee" },
  pickupTaskId: { type: mongoose.Schema.Types.ObjectId, ref: "Task" },
  deliveryTaskId: { type: mongoose.Schema.Types.ObjectId, ref: "Task" },

  isPaidAt: { type: String, enum: ["pickup", "delivery", null], default: null },
}, { timestamps: true });

module.exports = mongoose.model("Order", orderSchema);
