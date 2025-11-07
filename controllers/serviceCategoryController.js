const serviceCategory = require("../models/serviceCategoryModel");
const fs = require("fs");

exports.createServiceCategory = async (req, res) => {
  try {
    const { categoryName, description, pricePerPiece, estimatedDeliveryTime } = req.body;

    let profileImage = null;
    if (req.file) {
      const protocol = req.protocol; 
      const host = req.get("host"); 
      profileImage = `${protocol}://${host}/uploads/${req.file.filename}`;
    }

    const newCategory = await serviceCategory.create({
      categoryName,
      description,
      profileImage,
      pricePerPiece,
      estimatedDeliveryTime,
    });

    res.status(201).json({
      message: "Service Category created successfully",
      category: newCategory,
    });
  } catch (err) {
    console.error("Create Service Category Error:", err);
    res.status(500).json({ message: "Server Error" });
  }
};


exports.getAllServiceCategories = async (req, res) => {
    try {
        const categories = await serviceCategory.find();
        res.status(200).json({
            message: "Service Categories retrieved successfully",
            categories,
        });
    }
    catch (err) {
        console.error("Get All Service Categories Error:", err);
        res.status(500).json({ message: "Server Error" });
    }
};

exports.deleteServiceCategory = async (req, res) => {
    try {
        const { id } = req.params;
        const category = await serviceCategory.findByIdAndDelete(id);
        if (!category) {
            return res.status(404).json({ message: "Service Category not found" });
        }
        res.status(200).json({
            message: "Service Category deleted successfully",
        });
    }
    catch (err) {
        console.error("Delete Service Category Error:", err);
        res.status(500).json({ message: "Server Error" });
    }
};
exports.updateServiceCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = { ...req.body };

    const category = await serviceCategory.findById(id);
    if (!category) {
      return res.status(404).json({ message: "Service Category not found" });
    }

    if (req.file) {
      const protocol = req.protocol;
      const host = req.get("host");
      updates.profileImage = `${protocol}://${host}/uploads/${req.file.filename}`;

      if (category.profileImage) {
        const oldImagePath = category.profileImage.replace(/^https?:\/\/[^/]+\/uploads\//, "uploads/");
        if (fs.existsSync(oldImagePath)) {
          fs.unlinkSync(oldImagePath);
        }
      }
    }

    const updatedCategory = await serviceCategory.findByIdAndUpdate(id, updates, { new: true });

    res.status(200).json({
      message: "Service Category updated successfully",
      category: updatedCategory,
    });
  } catch (err) {
    console.error("Update Service Category Error:", err);
    res.status(500).json({ message: "Server Error" });
  }
};

exports.getServiceCategoryById = async (req, res) => {
    try {
        const { id } = req.params;
        const category = await serviceCategory.findById(id);
        if (!category) {
            return res.status(404).json({ message: "Service Category not found" });
        }
        res.status(200).json({
            message: "Service Category retrieved successfully",
            category,
        });
    }
    catch (err) {
        console.error("Get Service Category By ID Error:", err);
        res.status(500).json({ message: "Server Error" });
    }
};

