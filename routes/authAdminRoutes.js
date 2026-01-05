const express = require("express");
const jwt = require("jsonwebtoken");
const router = express.Router();

const { getSecret } = require("../config/secrets");

const AdminId = "YWF5YW5pbmZvdGVjaEBnbWFpbC5jb20=";

const ADMIN_EMAIL = getSecret("ADMIN_EMAIL");
const ADMIN_PASSWORD = getSecret("ADMIN_PASSWORD");
const JWT_SECRET = getSecret("JWT_SECRET");


router.post("/login", (req, res) => {
  const { email, password } = req.body;

  if (email !== ADMIN_EMAIL || password !== ADMIN_PASSWORD) {
    return res.status(401).json({ message: "Invalid credentials" });
  }

  const payload = {
    email,
    role: "admin",
  };

  const token = jwt.sign(payload, JWT_SECRET, {
    expiresIn: "100d",
  });

  return res.status(200).json({
    success: true,
    token,
    adminId: AdminId,
  });
});

module.exports = router;
