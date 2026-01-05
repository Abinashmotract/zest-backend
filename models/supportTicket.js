const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema(
  {
    senderType: {
      type: String,
      enum: ["user", "employee", "admin"],
      required: true,
    },

    senderId: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },

    message: {
      type: String,
      required: true,
      trim: true,
    },

    isRead: {
      type: Boolean,
      default: false,
    },

    sentAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const supportTicketSchema = new mongoose.Schema(
  {
    createdByType: {
      type: String,
      enum: ["user", "employee"],
      required: true,
    },

    createdById: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },

    subject: {
      type: String,
      trim: true,
    },

    status: {
      type: String,
      enum: ["open", "closed"],
      default: "open",
      index: true,
    },

    messages: {
      type: [messageSchema],
      default: [],
    },

    closedBy: {
      type: String,
      enum: ["admin", null],
      default: null,
    },

    closedAt: Date,
  },
  { timestamps: true }
);

supportTicketSchema.index(
  { createdByType: 1, createdById: 1, status: 1 }
);

module.exports = mongoose.model("SupportTicket", supportTicketSchema);
