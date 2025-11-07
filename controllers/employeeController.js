const path = require("path");
const bcrypt = require("bcryptjs");
const Employee = require("../models/employeeModel");
const Order = require("../models/orderModel");
const jwt = require("jsonwebtoken");
const fs = require("fs");
const generateOTP = require("../utils/generateOTP");
const sendEmail = require("../utils/sendEmail");

exports.registerEmployee = async (req, res) => {
  try {
    const { fullName, email, phoneNumber, position, password } = req.body;

    if (!fullName || !email || !phoneNumber || !position || !password) {
      return res.status(400).json({
        success: false,
        message: "All required fields must be provided.",
      });
    }

    const existing = await Employee.findOne({ $or: [{ email }, { phoneNumber }] });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: "Employee with this email or phone already exists",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    let profileImage = null;
    if (req.file) {
      const protocol = req.protocol;
      const host = req.get("host");
      profileImage = `${protocol}://${host}/uploads/${req.file.filename}`;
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
        <div style="max-width: 600px; background: white; padding: 20px; border-radius: 8px; margin: auto; box-shadow: 0 2px 6px rgba(0,0,0,0.1);">
          <h2 style="color: #333;">Welcome to Zest Dry Cleaners!</h2>
          <p>Dear <strong>${fullName}</strong>,</p>
          <p>We are happy to inform you that your employee account has been successfully created.</p>

          <div style="background-color:#f3f4f6; padding: 15px; border-radius: 8px; margin: 15px 0;">
            <p><strong>📧 Email:</strong> ${email}</p>
            <p><strong>📞 Phone:</strong> ${phoneNumber}</p>
            <p><strong>🔑 Temporary Password:</strong> ${password}</p>
          </div>

          <p style="color:#555;">
            For your security, please <strong>log in and reset your password</strong> immediately after your first login.
          </p>

          <a href="${process.env.ADMIN_PORTAL_URL || "#"}" 
             style="display:inline-block; background-color:#886b1bff; color:white; padding:10px 18px; text-decoration:none; border-radius:6px; margin-top:10px;">
             Go to Employee Portal
          </a>

          <hr style="margin: 20px 0; border: none; border-top: 1px solid #eee;">
          <p style="font-size: 12px; color: #888;">Zest Dry Cleaners • Employee Portal</p>
        </div>
      </div>
    `;

    await sendEmail(
      email,
      "Welcome to Zest Dry Cleaners – Your Account Details",
      htmlContent
    );

    res.status(201).json({
      success: true,
      message: "Employee registered successfully. Login details sent via email.",
      employee: newEmployee,
    });
  } catch (err) {
    console.error("Register Employee Error:", err);
    res.status(500).json({
      success: false,
      message: "Server Error while registering employee",
    });
  }
};

exports.editEmployee = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = { ...req.body };
    const employee = await Employee.findById(id);
    if (!employee) {
      return res.status(404).json({ message: "Employee not found" });
    }

    if (updates.password) {
      updates.password = await bcrypt.hash(updates.password, 10);
    }

    if (req.file) {
      const protocol = req.protocol;
      const host = req.get("host");
      updates.profileImage = `${protocol}://${host}/uploads/${req.file.filename}`;

      if (employee.profileImage) {
        const oldImagePath = employee.profileImage.replace(/^https?:\/\/[^/]+\/uploads\//, "uploads/");
        if (fs.existsSync(oldImagePath)) {
          fs.unlinkSync(oldImagePath);
        }
      }
    }

    const updated = await Employee.findByIdAndUpdate(id, updates, { new: true });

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
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const employee = await Employee.findOne({ email });
    if (!employee) {
      return res.status(404).json({ message: "Employee not found" });
    }

    if (employee.employeeStatus !== "active") {
      return res.status(403).json({ message: "Employee account is inactive" });
    }

    const isMatch = await bcrypt.compare(password, employee.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid password" });
    }

    const accessToken = jwt.sign(
      { id: employee._id, email: employee.email, role: "employee" },
      process.env.JWT_SECRET || "your_jwt_secret",
      { expiresIn: "1d" }
    );

    const refreshToken = jwt.sign(
      { id: employee._id, email: employee.email },
      process.env.JWT_REFRESH_SECRET || "your_refresh_secret",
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
    const employee = await Employee.findById(id);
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
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: "Email is required",
      });
    }

    const employee = await Employee.findOne({ email });
    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "No employee found with this email",
      });
    }

    const otp = generateOTP();
    const expiry = new Date(Date.now() + 15 * 60 * 1000);

    employee.passwordResetOtp = otp;
    employee.passwordResetOtpExpires = expiry;
    await employee.save();

    const htmlContent = `
      <div style="font-family: Arial, sans-serif; background-color: #f8f9fa; padding: 20px;">
        <div style="max-width: 600px; background: white; padding: 20px; border-radius: 8px; margin: auto; box-shadow: 0 2px 6px rgba(0,0,0,0.1);">
          <h2 style="color: #333;">Password Reset Request</h2>
          <p>Hello <strong>${employee.fullName}</strong>,</p>
          <p>Your OTP to reset your password is:</p>
          <h1 style="color: #886b1bff;">${otp}</h1>
          <p>This OTP will expire in <strong>15 minutes</strong>.</p>
          <p>If you didn’t request this, please ignore this email.</p>
          <hr style="margin: 20px 0; border: none; border-top: 1px solid #eee;">
          <p style="font-size: 12px; color: #888;">Zest Dry Cleaners • Employee Portal</p>
        </div>
      </div>
    `;

    await sendEmail(email, "Password Reset OTP - Zest Dry Cleaners", htmlContent);

    res.status(200).json({
      success: true,
      message: "Password reset OTP sent to your email",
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
    const { email, otp, newPassword } = req.body;

    if (!email || !otp || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Email, OTP, and new password are required",
      });
    }

    const employee = await Employee.findOne({ email });
    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "No employee found with this email",
      });
    }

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
      message: "Password reset successfully",
    });
  } catch (err) {
    console.error("Employee Reset Password Error:", err);
    res.status(500).json({
      success: false,
      message: "Server error while resetting password",
    });
  }
};