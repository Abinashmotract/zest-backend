const express = require("express");
const router = express.Router();
const {
  updateTaskStatus,
  getTasksByEmployee,
  getTasksByEmployeeAndDate,
} = require("../controllers/taskController");
const verifyToken = require("../middleware/verifyAuthToken");

router.put("/updateStatus/:taskId", verifyToken(['admin', 'employee']), updateTaskStatus);
router.get("/taskForEmployee/:employeeId", verifyToken(['admin', 'employee']), getTasksByEmployee);
router.get("/taskForTheDay/:employeeId", verifyToken(['admin', 'employee']), getTasksByEmployeeAndDate);

module.exports = router;
