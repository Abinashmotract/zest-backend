const express = require("express");
const router = express.Router();
const {
    registerEmployee,
    editEmployee,
    deleteEmployee,
    getAllEmployees,
    loginEmployee,
    getEmployeeById,
    getEmployeeTasksForDay,
    updateEmployeePassword,
    employeeForgotPassword,
    employeeResetPassword,
    updateEmployeeStatus
} = require("../controllers/employeeController");
const verifyToken = require("../middleware/verifyAuthToken");
const { upload, uploadToS3 } = require('../middleware/upload');

router.post("/register", verifyToken(['admin']), upload.single('profileImage'), uploadToS3, registerEmployee);
router.put("/update/:id", verifyToken(['admin','employee']), upload.single('profileImage'), uploadToS3, editEmployee);
router.delete("/delete/:id", verifyToken(['admin']), deleteEmployee);
router.get("/getAll", verifyToken(['admin']), getAllEmployees);
router.post("/login", loginEmployee);
router.get("/getById/:id", verifyToken(['admin', 'employee', 'user']), getEmployeeById);
router.get("/getTasksForDay/:employeeId/:date", verifyToken(['admin', 'employee']), getEmployeeTasksForDay);
router.put("/updatePassword/:employeeId", verifyToken(['employee']), updateEmployeePassword);
router.post("/forgotPassword", employeeForgotPassword);
router.post("/resetPassword", employeeResetPassword);
router.put("/updateStatus/:id", verifyToken(['admin']), updateEmployeeStatus);

module.exports = router;