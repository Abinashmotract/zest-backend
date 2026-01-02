const AdminNotification = require("../models/adminNotificationModel");

exports.sendAdminNotification = async ({
  title,
  body,
  notificationType,
}) => {
  try {
    if (!body) return null;

    const notification = await AdminNotification.create({
      title: title || "Admin Notification",
      body,
      notificationType,
    });

    return notification;
  } catch (error) {
    console.error("Admin Notification Error:", error.message);
    return null;
  }
};
