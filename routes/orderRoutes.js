const express = require('express');
const router = express.Router();
const verifyToken = require("../middleware/verifyAuthToken");
const {
    bookPickup,
    assignEmployeePickup,
    assignDeliveryEmployee,
    markPaymentReceived,
    updateOrderStatus,
    getOrderById,
    getAllOrders,
    getOrdersByUser,
    getOrdersByEmployee,
    getAllPayments,
    getOrderStats,
    getPaymentSummaryByDate,
    getAllEmployeesTaskSummaryByDate
} = require("../controllers/orderController");

router.post("/bookPickup", verifyToken(['user']), bookPickup);
router.put("/assignEmployeePickup/:orderId", verifyToken(['admin']), assignEmployeePickup);
router.put("/markPaymentReceived/:orderId", verifyToken(['admin', 'employee']), markPaymentReceived);
router.put("/updateOrderStatus/:orderId", verifyToken(['admin', 'employee']), updateOrderStatus);
router.get("/getOrderById/:orderId", verifyToken(['admin', 'employee', 'user']), getOrderById);
router.get("/getAllOrders", verifyToken(['admin']), getAllOrders);
router.get("/getOrdersByUser/:userId", verifyToken(['user','admin']), getOrdersByUser);
router.get("/getOrdersByEmployee/:employeeId", verifyToken(['employee','admin']), getOrdersByEmployee);
router.put("/assignDeliveryEmployee/:orderId", verifyToken(['admin']), assignDeliveryEmployee);
router.get("/getAllPayments", verifyToken(['admin']), getAllPayments);
router.get("/getOrderStats", verifyToken(['admin']),getOrderStats);
router.get("/paymentSummary", verifyToken(['admin']), getPaymentSummaryByDate);
router.get("/employeeTaskSummary", verifyToken(['admin']), getAllEmployeesTaskSummaryByDate);

module.exports = router;