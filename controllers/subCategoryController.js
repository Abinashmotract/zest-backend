const SubCategory = require("../models/subCategoryModel");
const ServiceCategory = require("../models/serviceCategoryModel");
const fs = require("fs");
const mongoose = require("mongoose");

exports.createSubCategory = async (req, res) => {
  try {
    const { category, subCategoryName, description } = req.body;

    const categoryExists = await ServiceCategory.findById(category);
    if (!categoryExists) {
      return res.status(400).json({ message: "Invalid Service Category ID" });
    }

    const profileImage = req.fileUrl || null;

    const newSubCategory = await SubCategory.create({
      category,
      subCategoryName,
      description,
      profileImage
    });

    res.status(201).json({
      message: "Sub Category created successfully",
      subCategory: newSubCategory
    });

  } catch (err) {
    console.error("Create Sub Category Error:", err);
    res.status(500).json({ message: "Server Error" });
  }
};


exports.getAllSubCategories = async (req, res) => {
  try {
    const { search = "", category } = req.query;

    const filter = {};

    if (search) {
      filter.subCategoryName = { $regex: search, $options: "i" };
    }

    if (category) {
      filter.category = category;
    }

    const subCategories = await SubCategory.find(filter)
      .populate("category", "categoryName");

    res.status(200).json({
      message: "Sub Categories retrieved successfully",
      subCategories
    });

  } catch (err) {
    console.error("Get All Sub Categories Error:", err);
    res.status(500).json({ message: "Server Error" });
  }
};

exports.getSubCategoryById = async (req, res) => {
  try {
    const { id } = req.params;

    const subCategory = await SubCategory.findById(id)
      .populate("category", "categoryName description");

    if (!subCategory) {
      return res.status(404).json({ message: "Sub Category not found" });
    }

    res.status(200).json({
      message: "Sub Category retrieved successfully",
      subCategory
    });

  } catch (err) {
    console.error("Get Sub Category By ID Error:", err);
    res.status(500).json({ message: "Server Error" });
  }
};

exports.updateSubCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = { ...req.body };

    const subCategory = await SubCategory.findById(id);
    if (!subCategory) {
      return res.status(404).json({ message: "Sub Category not found" });
    }

    if (updates.category) {
      const categoryExists = await ServiceCategory.findById(updates.category);
      if (!categoryExists) {
        return res.status(400).json({ message: "Invalid Service Category ID" });
      }
    }

    if (req.fileUrl) {
      updates.profileImage = req.fileUrl;
    }

    const updatedSubCategory = await SubCategory.findByIdAndUpdate(
      id,
      updates,
      { new: true }
    );

    res.status(200).json({
      message: "Sub Category updated successfully",
      subCategory: updatedSubCategory
    });

  } catch (err) {
    console.error("Update Sub Category Error:", err);
    res.status(500).json({ message: "Server Error" });
  }
};

exports.deleteSubCategory = async (req, res) => {
  try {
    const { id } = req.params;

    const subCategory = await SubCategory.findByIdAndDelete(id);
    if (!subCategory) {
      return res.status(404).json({ message: "Sub Category not found" });
    }

    res.status(200).json({
      message: "Sub Category deleted successfully"
    });

  } catch (err) {
    console.error("Delete Sub Category Error:", err);
    res.status(500).json({ message: "Server Error" });
  }
};

exports.getSubCategoriesByCategory = async (req, res) => {
  try {
    const { categoryId } = req.params;

    const subCategories = await SubCategory.find({ category: categoryId });

    res.status(200).json({
      message: "Sub Categories retrieved successfully",
      subCategories
    });

  } catch (err) {
    console.error("Get Sub Categories By Category Error:", err);
    res.status(500).json({ message: "Server Error" });
  }
};

exports.addServiceToSubCategory = async (req, res) => {
  try {
    const { subCategoryId } = req.params;
    const { serviceName, pricePerPiece, description, estimatedDeliveryTime } = req.body;

    const subCategory = await SubCategory.findById(subCategoryId);
    if (!subCategory) {
      return res.status(404).json({ message: "SubCategory not found" });
    }

    subCategory.services.push({
      serviceName,
      pricePerPiece,
      description,
      estimatedDeliveryTime
    });

    await subCategory.save();

    res.status(201).json({
      message: "Service added successfully",
      subCategory
    });

  } catch (err) {
    console.error("Add Service Error:", err);
    res.status(500).json({ message: "Server Error" });
  }
};

exports.updateServiceInSubCategory = async (req, res) => {
  try {
    const { subCategoryId, serviceId } = req.params;
    const updates = req.body;

    const subCategory = await SubCategory.findById(subCategoryId);
    if (!subCategory) {
      return res.status(404).json({ message: "SubCategory not found" });
    }

    const service = subCategory.services.id(serviceId);
    if (!service) {
      return res.status(404).json({ message: "Service not found" });
    }

    Object.assign(service, updates);
    await subCategory.save();

    res.status(200).json({
      message: "Service updated successfully",
      subCategory
    });

  } catch (err) {
    console.error("Update Service Error:", err);
    res.status(500).json({ message: "Server Error" });
  }
};

exports.deleteServiceFromSubCategory = async (req, res) => {
  try {
    const { subCategoryId, serviceId } = req.params;

    const subCategory = await SubCategory.findById(subCategoryId);
    if (!subCategory) {
      return res.status(404).json({ message: "SubCategory not found" });
    }

    const serviceExists = subCategory.services.id(serviceId);
    if (!serviceExists) {
      return res.status(404).json({ message: "Service not found" });
    }

    subCategory.services.pull(serviceId);
    await subCategory.save();

    res.status(200).json({
      message: "Service deleted successfully"
    });

  } catch (err) {
    console.error("Delete Service Error:", err);
    res.status(500).json({ message: "Server Error" });
  }
};
