const express = require("express");
const router = express.Router();
const notificationController = require("../controllers/notificationController");
const verifyToken = require("../middleware/verifyAuthToken");

router.post("/send", notificationController.sendNotification);
router.get("/get", verifyToken(['user','employee']), notificationController.getNotificationsByReceiver);
router.get("/admin", verifyToken(['admin']), notificationController.getAdminNotifications)

module.exports = router;
