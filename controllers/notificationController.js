const mongoose = require("mongoose");
const Notification = require("../models/notificationModel");
const DeviceToken = require("../models/deviceTokenModel");
const admin = require("../config/firebaseConfig");

exports.sendNotification = async (req, res) => {
  try {
    const { receiverId, title, body, notificationType } = req.body;

    if (!receiverId || !body) {
      return res.status(400).json({
        success: false,
        message: "receiverId and body are required"
      });
    }

    if (!mongoose.Types.ObjectId.isValid(receiverId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid receiverId"
      });
    }

    const notification = await Notification.create({
      receiverId,
      title,
      body,
      notificationType
    });

    const deviceTokens = await DeviceToken.find({ userId: receiverId });

    if (deviceTokens.length > 0) {
      for (const device of deviceTokens) {
        try {
          await admin.messaging().send({
            token: device.deviceToken,
            notification: {
              title: title || "Notification",
              body
            }
          });
        } catch (err) {
          console.error("FCM Error:", err.message);
        }
      }
    }

    return res.status(201).json({
      success: true,
      message:
        deviceTokens.length > 0
          ? "Notification sent & saved"
          : "Notification saved (no device token)",
      data: notification
    });
  } catch (error) {
    console.error("Send Notification Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error"
    });
  }
};

exports.getNotificationsByReceiver = async (req, res) => {
  try {
    const receiverId = req.user._id; 

    const { page = 1, limit = 10 } = req.query;

    const skip = (page - 1) * limit;

    const notifications = await Notification.find({ receiverId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Notification.countDocuments({ receiverId });

    return res.json({
      success: true,
      total,
      page: Number(page),
      totalPages: Math.ceil(total / limit),
      notifications
    });
  } catch (error) {
    console.error("Get Notifications Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error"
    });
  }
};
