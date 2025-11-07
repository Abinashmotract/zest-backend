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
const upload = require('../middleware/upload');

router.post("/register", verifyToken(['admin']), upload.single('profileImage'), registerEmployee);
router.put("/update/:id", verifyToken(['admin']), upload.single('profileImage'), editEmployee);
router.delete("/delete/:id", verifyToken(['admin']), deleteEmployee);
router.get("/getAll", verifyToken(['admin']), getAllEmployees);
router.post("/login", loginEmployee);
router.get("/getById/:id", verifyToken(['admin', 'employee', 'user']), getEmployeeById);
router.get("/getTasksForDay/:employeeId/:date", verifyToken(['admin', 'employee']), getEmployeeTasksForDay);
router.put("/updatePassword/:employeeId", verifyToken(['employee']), updateEmployeePassword);
router.post("/forgotPassword",verifyToken(['employee']), employeeForgotPassword);
router.post("/resetPassword",verifyToken(['employee']), employeeResetPassword);
router.put("/updateStatus/:id", verifyToken(['admin']), updateEmployeeStatus);

module.exports = router;