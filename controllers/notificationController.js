const mongoose = require("mongoose");
const Notification = require("../models/notificationModel");
const DeviceToken = require("../models/deviceTokenModel");
const admin = require("../config/firebaseConfig");
const AdminNotification = require("../models/adminNotificationModel")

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

exports.markNotificationAsRead = async (req, res) => {
  try {
    const { notificationId } = req.params;
    const userId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(notificationId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid notification ID",
      });
    }

    const notification = await Notification.findOneAndUpdate(
      {
        _id: notificationId,
        receiverId: userId, 
      },
      { isRead: true },
      { new: true }
    );

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: "Notification not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Notification marked as read",
      data: notification,
    });
  } catch (error) {
    console.error("Mark Notification Read Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

exports.deleteNotifications = async (req, res) => {
  try {
    const receiverId = req.user._id;
    const { notificationId } = req.body;

    if (
      notificationId === undefined ||
      (Array.isArray(notificationId) && notificationId.length === 0)
    ) {
      return res.status(200).json({
        success: true,
        message: "No notificationId provided. Nothing was deleted.",
        deletedCount: 0,
      });
    }

    if (Array.isArray(notificationId)) {
      const validIds = notificationId.filter(id =>
        mongoose.Types.ObjectId.isValid(id)
      );

      if (validIds.length === 0) {
        return res.status(400).json({
          success: false,
          message: "No valid notification IDs provided",
        });
      }

      const result = await Notification.deleteMany({
        _id: { $in: validIds },
        receiverId,
      });

      return res.status(200).json({
        success: true,
        message: "Selected notifications deleted successfully",
        deletedCount: result.deletedCount,
      });
    }

    if (!mongoose.Types.ObjectId.isValid(notificationId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid notification ID",
      });
    }

    const deleted = await Notification.findOneAndDelete({
      _id: notificationId,
      receiverId, 
    });

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Notification not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Notification deleted successfully",
      deletedCount: 1,
    });

  } catch (error) {
    console.error("Delete Notifications Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};




exports.getAdminNotifications = async (req, res) => {
  try {
    const { page = 1, limit = 10, isRead } = req.query;

    const pageNumber = Math.max(parseInt(page, 10), 1);
    const pageSize = Math.max(parseInt(limit, 10), 1);
    const skip = (pageNumber - 1) * pageSize;

    const query = {};

    if (isRead !== undefined) {
      query.isRead = isRead === "true";
    }

    const notifications = await AdminNotification.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(pageSize);

    const total = await AdminNotification.countDocuments();
    const readCount = await AdminNotification.countDocuments({ isRead: true });
    const unreadCount = await AdminNotification.countDocuments({ isRead: false });

    return res.status(200).json({
      success: true,
      data: notifications,
      counts: {
        total,
        read: readCount,
        unread: unreadCount,
      },
      pagination: {
        page: pageNumber,
        limit: pageSize,
        totalPages: Math.ceil(
          (isRead !== undefined
            ? await AdminNotification.countDocuments(query)
            : total) / pageSize
        ),
      },
    });
  } catch (error) {
    console.error("Get Admin Notifications Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

exports.markAllAdminNotificationsAsRead = async (req, res) => {
  try {
    const result = await AdminNotification.updateMany(
      { isRead: false },
      { $set: { isRead: true } }
    );

    return res.status(200).json({
      success: true,
      message: "All admin notifications marked as read",
      modifiedCount: result.modifiedCount,
    });
  } catch (error) {
    console.error("Mark All Admin Notifications Read Error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};
