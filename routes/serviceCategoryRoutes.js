const express = require("express");
const router = express.Router();
const upload = require('../middleware/upload');
const verifyToken = require("../middleware/verifyAuthToken");
const {
  createServiceCategory,
  updateServiceCategory,
  getAllServiceCategories,
  deleteServiceCategory,
  getServiceCategoryById,
} = require("../controllers/serviceCategoryController");

router.post("/create", verifyToken(['admin']), upload.single('profileImage'), createServiceCategory);
router.put("/update/:id", verifyToken(['admin']), upload.single('profileImage'), updateServiceCategory);
router.get("/getAll", verifyToken(['admin', 'employee', 'user']), getAllServiceCategories);
router.delete("/delete/:id", verifyToken(['admin']), deleteServiceCategory);
router.get("/getById/:id", verifyToken(['admin', 'employee', 'user']), getServiceCategoryById);

module.exports = router;