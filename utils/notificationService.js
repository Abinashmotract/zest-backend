const mongoose = require("mongoose");
const Notification = require("../models/notificationModel");
const DeviceToken = require("../models/deviceTokenModel");
const admin = require("../config/firebaseConfig");

exports.sendUserNotification = async ({
  receiverId,
  title,
  body,
  notificationType,
}) => {
  if (!receiverId || !body) return;

  if (!mongoose.Types.ObjectId.isValid(receiverId)) return;

  const notification = await Notification.create({
    receiverId,
    title,
    body,
    notificationType,
  });

  const deviceTokens = await DeviceToken.find({ userId: receiverId });

  for (const device of deviceTokens) {
    try {
      await admin.messaging().send({
        token: device.deviceToken,
        notification: {
          title: title || "Notification",
          body,
        },
        data: {
          notificationType: notificationType || "",
          notificationId: notification._id.toString(),
        },
      });
    } catch (err) {
      console.error("FCM Error:", err.message);
    }
  }

  return notification;
};
