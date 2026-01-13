const mongoose = require("mongoose");
const Notification = require("../models/notificationModel");
const DeviceToken = require("../models/deviceTokenModel");
const { userMessaging, employeeMessaging } = require("../config/firebaseConfig");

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

    // Only user tokens
    const deviceTokens = await DeviceToken.find({
      userId: receiverId,
      userType: "user",
    });

    for (const device of deviceTokens) {
      try {
        await userMessaging().send({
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
        console.error("User FCM Error:", err.message);
      }
    }

    return notification;
  } catch (error) {
    console.error("Send User Notification Error:", error);
  }
};



exports.sendEmployeeNotification = async ({
  receiverId,
  title,
  body,
  notificationType,
}) => {
  try {
    if (!receiverId || !body) return;
    if (!mongoose.Types.ObjectId.isValid(receiverId)) return;

    const notification = await Notification.create({
      receiverId,
      title,
      body,
      notificationType,
    });

    // Only employee tokens
    const deviceTokens = await DeviceToken.find({
      userId: receiverId,
      userType: "employee",
    });

    for (const device of deviceTokens) {
      try {
        await employeeMessaging().send({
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
        console.error("Employee FCM Error:", err.message);
      }
    }

    return notification;
  } catch (error) {
    console.error("Send Employee Notification Error:", error);
  }
};
