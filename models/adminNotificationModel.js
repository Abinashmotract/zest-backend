const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const adminNotificationSchema = new Schema(
  {
    title: {
      type: String
    },
    body: {
      type: String,
      required: true,
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    notificationType: {
      type: String,
      required: false,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('AdminNotification', adminNotificationSchema);
