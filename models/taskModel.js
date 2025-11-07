const mongoose = require("mongoose");

const taskSchema = new mongoose.Schema({
  orderId: { type: mongoose.Schema.Types.ObjectId, ref: "Order", required: true },
  employeeId: { type: mongoose.Schema.Types.ObjectId, ref: "Employee", required: true },
  pickupAddress: { type: mongoose.Schema.Types.ObjectId, ref: "Address", required: true },
  deliveryAddress: { type: mongoose.Schema.Types.ObjectId, ref: "Address", required: true },
  taskType: { type: String, enum: ["pickup", "delivery"], required: true },
  scheduledDate: { type: Date, required: true },
  timeSlot: { type: String, required: true },
  status: {
    type: String,
    enum: ["pending", "in-progress", "completed", "cancelled"],
    default: "pending",
  },
  notes: { type: String },
}, { timestamps: true });

module.exports = mongoose.model("Task", taskSchema);
