const express = require("express");
const jwt = require("jsonwebtoken");
const router = express.Router();

const { getSecrets } = require("../utils/awsSecrets");
let ADMIN_EMAIL, ADMIN_PASSWORD, JWT_SECRET; 

const AdminId = "YWF5YW5pbmZvdGVjaEBnbWFpbC5jb20=";

(async () => {
  try {
    const secrets = await getSecrets();

    ADMIN_EMAIL = secrets.ADMIN_EMAIL;
    ADMIN_PASSWORD = secrets.ADMIN_PASSWORD;
    JWT_SECRET = secrets.JWT_SECRET;

    if (!ADMIN_EMAIL || !ADMIN_PASSWORD || !JWT_SECRET) {
      console.log("Admin secrets not found in AWS or .env");
    } else {
      console.log("Admin secrets loaded successfully");
    }

  } catch (err) {
    console.error("Error loading admin secrets", err);
  }
})();

router.post("/login", (req, res) => {
  const { email, password } = req.body;

  if (email !== ADMIN_EMAIL || password !== ADMIN_PASSWORD) {
    return res.status(401).json({ message: "Invalid credentials" });
  }

  const payload = { email, userType: "admin" };
  const token = jwt.sign(payload, JWT_SECRET, { expiresIn: "100d" });

  res.json({ token, adminId: AdminId });
});

module.exports = router;
