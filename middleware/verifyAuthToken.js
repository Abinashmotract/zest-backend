const jwt = require("jsonwebtoken");
const User = require("../models/userModel");
const Employee = require("../models/employeeModel");

const AdminId = "YWF5YW5pbmZvdGVjaEBnbWFpbC5jb20=";
const { getSecrets } = require("../utils/awsSecrets");

let JWT_SECRET, JWT_REFRESH_SECRET, EMAIL_USER, EMAIL_PASS;

(async () => {
  try {
    const secrets = await getSecrets();

    JWT_SECRET = secrets.JWT_SECRET;
    JWT_REFRESH_SECRET = secrets.JWT_REFRESH_SECRET;
    EMAIL_USER = secrets.EMAIL_USER;
    EMAIL_PASS = secrets.EMAIL_PASS;
    ADMIN_EMAIL = secrets.ADMIN_EMAIL;
  } catch (err) {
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
      let userData = null;
      if (decoded.userType === "admin" || decoded.email === ADMIN_EMAIL) {
        role = "admin";
        userData = { adminId: AdminId, email: ADMIN_EMAIL };
      }

      else if (decoded.role === "employee" && decoded.id) {
        const employee = await Employee.findById(decoded.id);
        if (!employee) return res.status(404).json({ message: "Employee not found" });

        if (employee.employeeStatus !== "active") {
          return res.status(403).json({ message: "Employee account inactive" });
        }

        role = "employee";
        userData = employee;
      }
      else if (decoded.userId || (decoded.role === "user" && decoded.id)) {
        const userId = decoded.userId || decoded.id; 
        const user = await User.findById(userId);

        if (!user) return res.status(404).json({ message: "User not found" });

        if (user.userStatus !== "active") {
          return res.status(403).json({ message: "User account inactive" });
        }

        role = "user";
        userData = user;
      }

      if (!role) {
        return res.status(403).json({ message: "Access denied. Unknown role." });
      }

      if (allowedRoles.length && !allowedRoles.includes(role)) {
        return res.status(403).json({ message: `Access denied for ${role}` });
      }
      req.user = userData;
      req.role = role;

      next();
    } catch (err) {
      console.error("Token Verification Error:", err);
      return res.status(401).json({ message: "Invalid or expired token" });
    }
  };
};
