const jwt = require("jsonwebtoken");
const User = require("../models/userModel");
const Employee = require("../models/employeeModel");
const { getSecrets } = require("../utils/awsSecrets");

const AdminId = "YWF5YW5pbmZvdGVjaEBnbWFpbC5jb20=";

let JWT_SECRET, ADMIN_EMAIL;

(async () => {
  try {
    const secrets = await getSecrets();
    JWT_SECRET = secrets.JWT_SECRET;
    ADMIN_EMAIL = secrets.ADMIN_EMAIL;
  } catch (err) {
    console.error("Failed to load secrets");
  }
})();

module.exports = (allowedRoles = []) => {
  return async (req, res, next) => {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({ message: "Authorization token missing" });
      }

      const token = authHeader.split(" ")[1];
      const decoded = jwt.verify(token, JWT_SECRET);

      let role = null;
      let userPayload = null;

      /* ---------------- ADMIN ---------------- */
      if (decoded.userType === "admin" || decoded.email === ADMIN_EMAIL) {
        role = "admin";
        userPayload = {
          _id: AdminId,
          email: decoded.email || ADMIN_EMAIL,
        };
      }

      /* ---------------- EMPLOYEE ---------------- */
      else if (decoded.role === "employee" && decoded.id) {
        const employee = await Employee.findById(decoded.id);
        if (!employee) {
          return res.status(401).json({ message: "Invalid employee token" });
        }

        if (employee.employeeStatus !== "active") {
          return res.status(403).json({ message: "Employee account inactive" });
        }

        role = "employee";

        // 🔐 IMPORTANT: clone plain object, NOT mongoose document
        userPayload = {
          _id: employee._id,
          email: employee.email,
          phoneNumber: employee.phoneNumber,
          position: employee.position,
          employeeStatus: employee.employeeStatus,
        };
      }

      /* ---------------- USER ---------------- */
      else if (decoded.userId || (decoded.role === "user" && decoded.id)) {
        const userId = decoded.userId || decoded.id;
        const user = await User.findById(userId);

        if (!user) {
          return res.status(401).json({ message: "Invalid user token" });
        }

        if (user.userStatus !== "active") {
          return res.status(403).json({ message: "User account inactive" });
        }

        role = "user";

        userPayload = {
          _id: user._id,
          email: user.email,
          phoneNumber: user.phoneNumber,
          userStatus: user.userStatus,
        };
      }

      if (!role) {
        return res.status(403).json({ message: "Access denied. Unknown role." });
      }

      if (allowedRoles.length && !allowedRoles.includes(role)) {
        return res.status(403).json({ message: `Access denied for ${role}` });
      }

      /* ---------------- FINAL ATTACH ---------------- */
      req.user = userPayload;   // ✅ stable, safe
      req.role = role;

      next();
    } catch (err) {
      console.error("Token Verification Error:", err);
      return res.status(401).json({ message: "Invalid or expired token" });
    }
  };
};
