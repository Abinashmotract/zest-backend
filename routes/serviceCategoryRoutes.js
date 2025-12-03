const express = require("express");
const router = express.Router();
const { upload, uploadToS3 } = require('../middleware/upload');
const verifyToken = require("../middleware/verifyAuthToken");
const {
  createServiceCategory,
  updateServiceCategory,
  getAllServiceCategories,
  deleteServiceCategory,
  getServiceCategoryById,
} = require("../controllers/serviceCategoryController");

router.post("/create", verifyToken(['admin']), upload.single('profileImage'), uploadToS3, createServiceCategory);
router.put("/update/:id", verifyToken(['admin']), upload.single('profileImage'), uploadToS3, updateServiceCategory);
router.get("/getAll", verifyToken(['admin', 'employee', 'user']), getAllServiceCategories);
router.delete("/delete/:id", verifyToken(['admin']), deleteServiceCategory);
router.get("/getById/:id", verifyToken(['admin', 'employee', 'user']), getServiceCategoryById);

module.exports = router;