const express = require("express");
const router = express.Router();
const subCategoryController = require("../controllers/subCategoryController");
const { upload, uploadToS3 } = require('../middleware/upload');
const verifyToken = require("../middleware/verifyAuthToken");

router.post("/create",verifyToken(['admin']), upload.single('profileImage'), uploadToS3, subCategoryController.createSubCategory);
router.get("/getAll",verifyToken(['admin','user','employee']), subCategoryController.getAllSubCategories);
router.get("/getById/:id", verifyToken(['admin','user','employee']),subCategoryController.getSubCategoryById);
router.put("/update/:id", verifyToken(['admin']), upload.single('profileImage'), uploadToS3, subCategoryController.updateSubCategory);
router.delete("/delete/:id", verifyToken(['admin']),subCategoryController.deleteSubCategory);
router.get("/getByCategory/:categoryId",verifyToken(['admin','user','employee']), subCategoryController.getSubCategoriesByCategory);
router.post("/addService/:subCategoryId",verifyToken(['admin']),subCategoryController.addServiceToSubCategory);
router.put("/updateService/:subCategoryId/:serviceId", verifyToken(['admin']),subCategoryController.updateServiceInSubCategory );
router.delete("/delete/:subCategoryId/:serviceId", verifyToken(['admin']), subCategoryController.deleteServiceFromSubCategory)

module.exports = router;
