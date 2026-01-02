const express = require('express');
const router = express.Router();
const verifyToken = require("../middleware/verifyAuthToken");
const {
    submitFeedback,
    getFeedbackByOrder,
    deleteFeedback,
    getAllFeedback,
    getFeedbackForEmployee,
    getEmployeeAvgRating,
    getFeedbackByOrderId
} = require("../controllers/feedbackController");

router.post("/submit", verifyToken(['user']), submitFeedback);
router.get("/getByOrder/:orderId", verifyToken(['user','admin']), getFeedbackByOrder);
router.delete("/:feedbackId", verifyToken(['admin']), deleteFeedback);
router.get("/getAll", verifyToken(['admin','user']), getAllFeedback);
router.get("/employee/:employeeId", verifyToken(['admin','employee']), getFeedbackForEmployee);
router.get("/avgRating/:employeeId", verifyToken(['admin','employee']), getEmployeeAvgRating);
router.get("/getByOrderId/:orderId", verifyToken(['user','admin']), getFeedbackByOrderId);

module.exports = router;
