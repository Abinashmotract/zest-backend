const express = require("express");
const jwt = require("jsonwebtoken");
const router = express.Router();

const AdminId = "YWF5YW5pbmZvdGVjaEBnbWFpbC5jb20=";


(async () => {
  try {
    if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD || !process.env.JWT_SECRET) {
      console.log("env has no such secrets")
    } else {
      console.log("secrets found in env");
    }
  } catch (err) {
    console.error("❌ Error loading secrets", err);
  }
})();

router.post("/login", (req, res) => {
  const { email, password } = req.body;

  if (email !== process.env.ADMIN_EMAIL || password !== process.env.ADMIN_PASSWORD) {
    return res.status(401).json({ message: "Invalid credentials" });
  }

  const payload = { email, userType: "admin" };
  const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: "100d" });

  res.json({ token, adminId: AdminId });
});


module.exports = router;
