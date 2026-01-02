const express = require("express");
const router = express.Router();
const notificationController = require("../controllers/notificationController");
const verifyToken = require("../middleware/verifyAuthToken");

router.post("/send", notificationController.sendNotification);
router.get("/get", verifyToken(['user','employee']), notificationController.getNotificationsByReceiver);
router.patch(
  "/read/:notificationId",
   verifyToken(['user','employee']),
  notificationController.markNotificationAsRead
);
router.get("/admin", verifyToken(['admin']), notificationController.getAdminNotifications);
router.patch("/readAll",verifyToken(['admin']), notificationController.markAllAdminNotificationsAsRead)
router.delete("/delete", verifyToken(['user']),notificationController.deleteNotifications);

router.delete(
  "/delete/:notificationId"
  ,verifyToken(['user']),
  notificationController.deleteNotifications
);
module.exports = router;
