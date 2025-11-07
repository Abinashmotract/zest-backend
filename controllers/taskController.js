const mongoose = require("mongoose");
const Task = require("../models/taskModel");
const Order = require("../models/orderModel");

exports.updateTaskStatus = async (req, res) => {
  try {
    const { taskId } = req.params;
    const { status, notes } = req.body;

    const task = await Task.findById(taskId).populate("orderId");
    if (!task) return res.status(404).json({ message: "Task not found" });

    task.status = status;
    if (notes) task.notes = notes;
    await task.save();

    const order = task.orderId;

    if (status === "completed") {
      if (task.taskType === "pickup") {
        order.orderStatus = "picked-up";
      } else if (task.taskType === "delivery") {
        order.orderStatus = "delivered";
      }
      await order.save();
    }

    res.status(200).json({
      success: true,
      message: `Task status updated to ${status}`,
      task,
      order,
    });
  } catch (error) {
    console.error("Error updating task status:", error);
    res.status(500).json({ success: false, message: "Internal Server Error", error });
  }
};


exports.getTasksByEmployee = async (req, res) => {
  try {
    const { employeeId } = req.params;
    const { status } = req.query; 

    const query = { employeeId };

    const validStatuses = ["pending", "in-progress", "completed", "cancelled"];
    if (status) {
      if (!validStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid status filter. Allowed values: pending, in-progress, completed, cancelled",
        });
      }
      query.status = status;
    }

    const tasks = await Task.find(query)
      .populate({
        path: "orderId",
        populate: [
          { path: "userId", select: "fullName email phoneNumber" },
          { path: "pickupAddress" },
          { path: "deliveryAddress" },
        ],
      })
      .sort({ scheduledDate: 1, timeSlot: 1, createdAt: -1 });

    if (!tasks.length) {
      return res.status(404).json({
        success: false,
        message: status
          ? `No ${status} tasks found for this employee`
          : "No tasks found for this employee",
      });
    }

    res.status(200).json({
      success: true,
      message: status
        ? `Tasks retrieved successfully with status: ${status}`
        : "Tasks retrieved successfully",
      count: tasks.length,
      tasks,
    });
  } catch (error) {
    console.error("Error fetching tasks:", error);
    res.status(500).json({
      success: false,
      message: "Internal Server Error",
      error,
    });
  }
};


exports.getTasksByEmployeeAndDate = async (req, res) => {
  try {
    const { employeeId } = req.params;
    const { date } = req.query;

    if (!date) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid date in query (YYYY-MM-DD)",
      });
    }

    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    const tasks = await Task.find({
      employeeId,
      scheduledDate: { $gte: startOfDay, $lte: endOfDay },
    })
      .populate({
        path: "orderId",
        populate: [
          { path: "userId", select: "fullName email phoneNumber" },
          { path: "pickupAddress" },
          { path: "deliveryAddress" },
        ],
      })
      .sort({ timeSlot: 1, createdAt: -1 });

    res.status(200).json({
      success: true,
      message:
        tasks.length > 0
          ? `Tasks for ${date} retrieved successfully`
          : `No tasks available for ${date}`,
      count: tasks.length,
      tasks,
    });
  } catch (error) {
    console.error("Error fetching employee tasks by date:", error);
    res.status(500).json({
      success: false,
      message: "Internal Server Error",
      error,
    });
  }
};

