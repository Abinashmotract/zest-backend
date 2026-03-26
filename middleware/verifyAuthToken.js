const jwt = require("jsonwebtoken");
const User = require("../models/userModel");
const Employee = require("../models/employeeModel");
const { getSecret } = require("../config/secrets");

const AdminId = "YWF5YW5pbmZvdGVjaEBnbWFpbC5jb20=";

module.exports = (allowedRoles = []) => {
  return async (req, res, next) => {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({ message: "Authorization token missing" });
      }

      const token = authHeader.split(" ")[1];

      const JWT_SECRET = await getSecret("JWT_SECRET");
      const ADMIN_EMAIL = await getSecret("ADMIN_EMAIL");

      const decoded = jwt.verify(token, JWT_SECRET);

      let role = null;
      let userPayload = null;

      if (decoded.userType === "admin" || decoded.email === ADMIN_EMAIL) {
        role = "admin";
        userPayload = {
          _id: AdminId,
          email: decoded.email || ADMIN_EMAIL,
        };
      }

      else if (decoded.role === "employee" && decoded.id) {
        const employee = await Employee.findById(decoded.id);
        if (!employee) {
          return res.status(401).json({ message: "Invalid employee token" });
        }

        if (employee.employeeStatus !== "active") {
          return res.status(403).json({ message: "Employee account inactive" });
        }

        role = "employee";
        userPayload = {
          _id: employee._id,
          email: employee.email,
          phoneNumber: employee.phoneNumber,
          position: employee.position,
          employeeStatus: employee.employeeStatus,
        };
      }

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
      req.user = userPayload;
      req.role = role;

      next();
    } catch (err) {
      console.error("Token Verification Error:", err);
      return res.status(401).json({ message: "Invalid or expired token" });
    }
  };
};

// module.exports = (allowedRoles = []) => {
//   return async (req, res, next) => {
//     try {
//       const authHeader = req.headers.authorization;

//       // ✅ CASE 1: Token NOT provided → allow as guest
//       if (!authHeader || !authHeader.startsWith("Bearer ")) {
//         req.user = null;
//         req.role = "guest";

//         // agar role restriction hai toh check karo
//         // if (allowedRoles.length && !allowedRoles.includes("guest")) {
//         //   return res.status(403).json({ message: "Access denied for guest" });
//         // }

//         if (!authHeader || !authHeader.startsWith("Bearer ")) {
//           req.user = null;
//           req.role = "guest";

//           // ❗ IMPORTANT CHANGE: skip role check for guest
//           return next();
//         }

//         return next();
//       }

//       // ✅ CASE 2: Token provided → verify
//       const token = authHeader.split(" ")[1];

//       const JWT_SECRET = await getSecret("JWT_SECRET");
//       const ADMIN_EMAIL = await getSecret("ADMIN_EMAIL");

//       const decoded = jwt.verify(token, JWT_SECRET);

//       let role = null;
//       let userPayload = null;

//       // ✅ ADMIN
//       if (decoded.userType === "admin" || decoded.email === ADMIN_EMAIL) {
//         role = "admin";
//         userPayload = {
//           _id: AdminId,
//           email: decoded.email || ADMIN_EMAIL,
//         };
//       }

//       // ✅ EMPLOYEE
//       else if (decoded.role === "employee" && decoded.id) {
//         const employee = await Employee.findById(decoded.id);

//         if (!employee) {
//           return res.status(401).json({ message: "Invalid employee token" });
//         }

//         if (employee.employeeStatus !== "active") {
//           return res.status(403).json({ message: "Employee account inactive" });
//         }

//         role = "employee";
//         userPayload = {
//           _id: employee._id,
//           email: employee.email,
//           phoneNumber: employee.phoneNumber,
//           position: employee.position,
//           employeeStatus: employee.employeeStatus,
//         };
//       }

//       // ✅ USER
//       else if (decoded.userId || (decoded.role === "user" && decoded.id)) {
//         const userId = decoded.userId || decoded.id;
//         const user = await User.findById(userId);

//         if (!user) {
//           return res.status(401).json({ message: "Invalid user token" });
//         }

//         if (user.userStatus !== "active") {
//           return res.status(403).json({ message: "User account inactive" });
//         }

//         role = "user";
//         userPayload = {
//           _id: user._id,
//           email: user.email,
//           phoneNumber: user.phoneNumber,
//           userStatus: user.userStatus,
//         };
//       }

//       if (!role) {
//         return res
//           .status(403)
//           .json({ message: "Access denied. Unknown role." });
//       }

//       // ✅ Role check
//       if (allowedRoles.length && !allowedRoles.includes(role)) {
//         return res.status(403).json({ message: `Access denied for ${role}` });
//       }

//       req.user = userPayload;
//       req.role = role;

//       next();
//     } catch (err) {
//       console.error("Token Verification Error:", err);

//       // ❗ OPTIONAL BEHAVIOR: token invalid ho toh bhi guest allow karo
//       req.user = null;
//       req.role = "guest";

//       if (allowedRoles.length && !allowedRoles.includes("guest")) {
//         return res.status(401).json({ message: "Invalid or expired token" });
//       }
//     }
//   };
// };
