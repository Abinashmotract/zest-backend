const express = require("express");
const router = express.Router();
const {
    getUserProfile,
    getAllUsers,
} = require("../controllers/userController");
const verifyToken = require("../middleware/verifyAuthToken");

router.get("/profile/:userId", verifyToken(['user','employee','admin']), getUserProfile);
router.get("/getAll", verifyToken(['admin']), getAllUsers);

module.exports = router;


