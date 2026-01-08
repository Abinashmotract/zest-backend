const mongoose = require("mongoose");
const Notification = require("../models/notificationModel");
const DeviceToken = require("../models/deviceTokenModel");
const admin = require("../config/firebaseConfig");

exports.sendUserNotification = async ({
  receiverId,
  title,
  body,
  notificationType,
  orderId,
}) => {
  try {
    if (!receiverId || !body) return;
    if (!mongoose.Types.ObjectId.isValid(receiverId)) return;

    const notification = await Notification.create({
      receiverId,
      title,
      body,
      notificationType,
      orderId, 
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
            orderId: orderId ? orderId.toString() : "",
          },
        });
      } catch (err) {
        console.error("FCM Error:", err.message);
      }
    }

    return notification;
  } catch (error) {
    console.error("Send User Notification Error:", error);
  }
};
