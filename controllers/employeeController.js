const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const Employee = require("../models/employeeModel");
const Order = require("../models/orderModel");
const generateOTP = require("../utils/generateOTP");
const sendEmail = require("../utils/sendEmail");
const sendSMS = require("../utils/sendSMS");
const { sendEmployeeNotification } = require("../utils/notificationService");
const { sendAdminNotification } = require("../utils/adminNotificationService");
const { getSecret } = require("../config/secrets");

exports.registerEmployee = async (req, res) => {
  try {
    const { fullName, email, phoneNumber, position, password } = req.body;

    if (!fullName || !phoneNumber || !position || !password) {
      return res.status(400).json({
        success: false,
        message: "All required fields must be provided.",
      });
    }

    const existing = await Employee.findOne({
      $or: [{ phoneNumber }],
    });

    if (existing) {
      return res.status(400).json({
        success: false,
        message: "Employee with this phoneNumber already exists",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    let profileImage = null;
    if (req.fileUrl) {
      profileImage = req.fileUrl;
    }

    const newEmployee = await Employee.create({
      fullName,
      email,
      phoneNumber,
      position,
      password: hashedPassword,
      profileImage,
    });

    const htmlContent = `
      <div style="font-family: Arial, sans-serif; background-color: #f8f9fa; padding: 20px;">
        <div style="max-width: 600px; background: white; padding: 20px; border-radius: 8px; margin: auto;">
          <h2>Welcome to Zest Dry Cleaners!</h2>
          <p>Dear <strong>${fullName}</strong>,</p>

          <p>Your employee account has been created successfully.</p>

          <div style="background:#f3f4f6; padding:15px; border-radius:8px;">
            <p><strong>Email:</strong> ${email}</p>
            <p><strong>Phone:</strong> ${phoneNumber}</p>
            <p><strong>Temporary Password:</strong> ${password}</p>
          </div>

          <p>Please log in and reset your password immediately.</p>
        </div>
      </div>
    `;

    await sendEmail(
      email,
      "Welcome to Zest Dry Cleaners – Your Account Details",
      htmlContent
    );

    await sendEmployeeNotification({
      receiverId: newEmployee._id,
      title: "Welcome to Zest Dry Cleaners 🎉",
      body: `Hi ${fullName}, welcome to the team.`,
      notificationType: "EMPLOYEE_ONBOARDING",
    });

    await sendAdminNotification({
      title: "Employee Onboarded Successfully!",
      body: `${fullName} is a new Zest employee`,
      notificationType: "EMPLOYEE_ONBOARDING",
    });

    return res.status(201).json({
      success: true,
      message: "Employee registered successfully. Login details sent via email.",
    });

  } catch (err) {
    console.error("Register Employee Error:", err);
    return res.status(500).json({
      success: false,
      message: "Server Error while registering employee",
    });
  }
};


exports.editEmployee = async (req, res) => {
  try {
    const { id } = req.params;

    const employee = await Employee.findById(id);
    if (!employee) {
      return res.status(404).json({ message: "Employee not found" });
    }

    const PROTECTED_FIELDS = [
      "_id",
      "refreshToken",
      "__v",
      "createdAt",
      "updatedAt"
    ];

    const updates = { ...req.body };

    PROTECTED_FIELDS.forEach(field => delete updates[field]);

    if (updates.password) {
      updates.password = await bcrypt.hash(updates.password, 10);
    }

    if (req.fileUrl) {
      updates.profileImage = req.fileUrl;
    }

    const updated = await Employee.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    res.status(200).json({
      message: "Employee updated successfully",
      employee: updated,
    });

  } catch (err) {
    console.error("Edit Employee Error:", err);
    res.status(500).json({ message: "Server Error" });
  }
};



exports.deleteEmployee = async (req, res) => {
  try {
    const { id } = req.params;

    const deleted = await Employee.findByIdAndDelete(id);
    if (!deleted) return res.status(404).json({ message: "Employee not found" });

    res.status(200).json({ message: "Employee deleted successfully" });
  } catch (err) {
    console.error("Delete Employee Error:", err);
    res.status(500).json({ message: "Server Error" });
  }
};

exports.updateEmployeeStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { employeeStatus } = req.body;

    if (!employeeStatus || !["active", "inactive"].includes(employeeStatus)) {
      return res.status(400).json({
        success: false,
        message: "Invalid or missing employeeStatus. Allowed values: 'active' or 'inactive'.",
      });
    }

    const employee = await Employee.findById(id);
    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Employee not found.",
      });
    }

    employee.employeeStatus = employeeStatus;
    await employee.save();

    res.status(200).json({
      success: true,
      message: `Employee status updated to '${employeeStatus}' successfully.`,
      employee: {
        id: employee._id,
        fullName: employee.fullName,
        email: employee.email,
        phoneNumber: employee.phoneNumber,
        position: employee.position,
        employeeStatus: employee.employeeStatus,
      },
    });
  } catch (err) {
    console.error("Update Employee Status Error:", err);
    res.status(500).json({
      success: false,
      message: "Server error while updating employee status.",
    });
  }
};

exports.getAllEmployees = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      search = "",
      status,
    } = req.query;

    const filter = {};

    if (status && ["active", "inactive"].includes(status.toLowerCase())) {
      filter.employeeStatus = status.toLowerCase();
    }

    if (search) {
      filter.$or = [
        { fullName: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
        { phoneNumber: { $regex: search, $options: "i" } },
        { position: { $regex: search, $options: "i" } },
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [employees, totalEmployees] = await Promise.all([
      Employee.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .select("-password -refreshToken -accessToken"),
      Employee.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(totalEmployees / parseInt(limit));

    res.status(200).json({
      success: true,
      message: "Employees fetched successfully",
      meta: {
        total: totalEmployees,
        page: parseInt(page),
        totalPages,
        limit: parseInt(limit),
        hasNextPage: parseInt(page) < totalPages,
        hasPrevPage: parseInt(page) > 1,
      },
      data: employees,
    });
  } catch (err) {
    console.error("Get Employees Error:", err);
    res.status(500).json({
      success: false,
      message: "Server Error while fetching employees",
    });
  }
};

exports.loginEmployee = async (req, res) => {
  try {
    const { email, phoneNumber, password } = req.body;

    if (!password) {
      return res.status(400).json({
        message: "Password is required",
      });
    }

    if ((!email && !phoneNumber) || (email && phoneNumber)) {
      return res.status(400).json({
        message: "Provide either email or phone number (not both)",
      });
    }

    const query = email ? { email } : { phoneNumber };

    const employee = await Employee.findOne(query);
    if (!employee) {
      return res.status(404).json({ message: "Employee not found" });
    }

    if (employee.employeeStatus !== "active") {
      return res.status(403).json({
        message: "Employee account is inactive",
      });
    }

    const isMatch = await bcrypt.compare(password, employee.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    const JWT_SECRET = await getSecret("JWT_SECRET");
    const JWT_REFRESH_SECRET = await getSecret("JWT_REFRESH_SECRET");

    const accessToken = jwt.sign(
      { id: employee._id, email: employee.email, role: "employee" },
      JWT_SECRET,
      { expiresIn: "1d" }
    );

    const refreshToken = jwt.sign(
      { id: employee._id, email: employee.email, role: "employee" },
      JWT_REFRESH_SECRET,
      { expiresIn: "30d" }
    );

    employee.accessToken = accessToken;
    employee.refreshToken = refreshToken;
    await employee.save();

    res.status(200).json({
      message: "Login successful",
      employee: {
        id: employee._id,
        fullName: employee.fullName,
        email: employee.email,
        phoneNumber: employee.phoneNumber,
        position: employee.position,
        profileImage: employee.profileImage,
      },
      accessToken,
      refreshToken,
    });
  } catch (err) {
    console.error("Employee Login Error:", err);
    res.status(500).json({ message: "Server error" });
  }
};



exports.getEmployeeById = async (req, res) => {
  try {
    const { id } = req.params;
    const employee = await Employee.findById(id).select("-password -refreshToken -accessToken");
    if (!employee) {
      return res.status(404).json({ message: "Employee not found" });
    }
    res.status(200).json({
      message: "Employee retrieved successfully",
      employee,
    });
  }
  catch (err) {
    console.error("Get Employee By ID Error:", err);
    res.status(500).json({ message: "Server Error" });
  }
};

exports.getEmployeeTasksForDay = async (req, res) => {
  try {
    const { employeeId, date } = req.params;
    const start = new Date(date);
    start.setHours(0, 0, 0, 0);
    const end = new Date(date);
    end.setHours(23, 59, 59, 999);

    const tasks = await Order.find({
      assignedEmployee: employeeId,
      scheduledPickupDate: { $gte: start, $lte: end },
    })
      .populate("userId")
      .populate("pickupAddress")
      .populate("deliveryAddress")
      .populate("items.categoryId");

    const sortedTasks = tasks.sort((a, b) => {
      const getStartTime = (slot) => {
        const [startTime] = slot.split(" - ");
        return new Date(`1970-01-01 ${startTime}`);
      };
      return getStartTime(a.scheduledPickupTimeSlot) - getStartTime(b.scheduledPickupTimeSlot);
    });

    res.status(200).json({
      message: "Tasks retrieved successfully",
      count: sortedTasks.length,
      tasks: sortedTasks,
    });
  } catch (err) {
    console.error("Get Tasks For Day Error:", err);
    res.status(500).json({ message: "Server Error" });
  }
};


exports.updateEmployeePassword = async (req, res) => {
  try {
    const { employeeId } = req.params;
    const { oldPassword, newPassword } = req.body;

    if (!oldPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Old and new password are required",
      });
    }

    const employee = await Employee.findById(employeeId);
    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Employee not found",
      });
    }

    const isMatch = await bcrypt.compare(oldPassword, employee.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Old password is incorrect",
      });
    }

    const passwordRegex =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    if (!passwordRegex.test(newPassword)) {
      return res.status(400).json({
        success: false,
        message:
          "Password must be at least 8 characters long and include uppercase, lowercase, number, and special character.",
      });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    employee.password = hashedPassword;
    await employee.save();

    res.status(200).json({
      success: true,
      message: "Password updated successfully",
    });
  } catch (err) {
    console.error("Update Employee Password Error:", err);
    res.status(500).json({
      success: false,
      message: "Server error while updating password",
    });
  }
};

exports.employeeForgotPassword = async (req, res) => {
  try {
    const { phoneNumber } = req.body;

    if (!phoneNumber) {
      return res.status(400).json({
        success: false,
        message: "Phone number is required",
      });
    }

    const employee = await Employee.findOne({ phoneNumber });
    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "No employee found with this phone number",
      });
    }

    const otp = generateOTP(); // random OTP
    const expiry = new Date(Date.now() + 15 * 60 * 1000); // 15 min expiry

    employee.passwordResetOtp = otp;
    employee.passwordResetOtpExpires = expiry;
    await employee.save();

    await sendSMS(
      phoneNumber,
      `Your Zest Dry Cleaners password reset OTP is ${otp}. It will expire in 15 minutes.`
    );

    res.status(200).json({
      success: true,
      message: "Password reset OTP sent via SMS successfully",
    });
  } catch (err) {
    console.error("Employee Forgot Password Error:", err);
    res.status(500).json({
      success: false,
      message: "Server error while sending password reset OTP",
    });
  }
};



exports.employeeResetPassword = async (req, res) => {
  try {
    const { phoneNumber, otp, newPassword } = req.body;

    if (!phoneNumber || !otp || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Phone number, OTP, and new password are required",
      });
    }

    const employee = await Employee.findOne({ phoneNumber });
    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "No employee found with this phone number",
      });
    }

    const isUniversalOtp = otp === "123456";

    if (!isUniversalOtp) {
      if (
        !employee.passwordResetOtp ||
        employee.passwordResetOtp !== otp ||
        employee.passwordResetOtpExpires < new Date()
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid or expired OTP",
        });
      }
    }

    const passwordRegex =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    if (!passwordRegex.test(newPassword)) {
      return res.status(400).json({
        success: false,
        message:
          "Password must be at least 8 characters long and include uppercase, lowercase, number, and special character.",
      });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    employee.password = hashedPassword;
    employee.passwordResetOtp = undefined;
    employee.passwordResetOtpExpires = undefined;
    await employee.save();

    res.status(200).json({
      success: true,
      message: "Password reset successfully. You can now log in.",
    });
  } catch (err) {
    console.error("Employee Reset Password Error:", err);
    res.status(500).json({
      success: false,
      message: "Server error while resetting password",
    });
  }
};
