const Cart = require("../models/cartModel");
const ServiceCategory = require("../models/serviceCategoryModel");

exports.addToCart = async (req, res) => {
  try {
    const userId = req.user._id;
    let { categoryId, quantity } = req.body;

    if (!categoryId) {
      return res.status(400).json({ message: "Category ID is required" });
    }

    quantity = Number(quantity) || 1;

    const category = await ServiceCategory.findById(categoryId);
    if (!category) {
      return res.status(404).json({ message: "Service category not found" });
    }

    let cart = await Cart.findOne({ userId });

    if (!cart) {
      cart = new Cart({
        userId,
        selectedCategories: [{ categoryId, quantity }],
      });
    } else {
      const existingItem = cart.selectedCategories.find(
        (item) => item.categoryId.toString() === categoryId
      );

      if (existingItem) {
        existingItem.quantity += quantity; 
      } else {
        cart.selectedCategories.push({ categoryId, quantity });
      }
    }

    await cart.save();
    res.status(200).json({ message: "Cart updated successfully", cart });
  } catch (error) {
    console.error("Add to Cart Error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

exports.getCart = async (req, res) => {
  try {
    const userId = req.user._id;

    const cart = await Cart.findOne({ userId }).populate(
      "selectedCategories.categoryId",
      "categoryName description pricePerPiece estimatedDeliveryTime profileImage"
    );

    if (!cart) {
      return res.status(200).json({ message: "Cart is empty", cart: { selectedCategories: [] } });
    }

    const totalAmount = cart.selectedCategories.reduce((total, item) => {
      const price = item.categoryId?.pricePerPiece || 0;
      return total + price * item.quantity;
    }, 0);

    res.status(200).json({ cart, totalAmount });
  } catch (error) {
    console.error("Get Cart Error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

exports.updateQuantity = async (req, res) => {
  try {
    const userId = req.user._id;
    const { categoryId, quantity } = req.body;

    if (!categoryId || quantity < 1) {
      return res.status(400).json({ message: "Valid categoryId and quantity required" });
    }

    const cart = await Cart.findOne({ userId });
    if (!cart) return res.status(404).json({ message: "Cart not found" });

    const item = cart.selectedCategories.find(
      (item) => item.categoryId.toString() === categoryId
    );

    if (!item) return res.status(404).json({ message: "Item not found in cart" });

    item.quantity = quantity;
    await cart.save();

    res.status(200).json({ message: "Quantity updated successfully", cart });
  } catch (error) {
    console.error("Update Quantity Error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

exports.removeItem = async (req, res) => {
  try {
    const userId = req.user._id;
    const { categoryId } = req.body;

    if (!categoryId) {
      return res.status(400).json({ message: "Category ID required" });
    }

    const cart = await Cart.findOne({ userId });
    if (!cart) return res.status(404).json({ message: "Cart not found" });

    cart.selectedCategories = cart.selectedCategories.filter(
      (item) => item.categoryId.toString() !== categoryId
    );

    await cart.save();
    res.status(200).json({ message: "Item removed successfully", cart });
  } catch (error) {
    console.error("Remove Item Error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

exports.clearCart = async (req, res) => {
  try {
    const userId = req.user._id;

    const cart = await Cart.findOne({ userId });
    if (!cart) return res.status(404).json({ message: "Cart not found" });

    cart.selectedCategories = [];
    await cart.save();

    res.status(200).json({ message: "Cart cleared successfully" });
  } catch (error) {
    console.error("Clear Cart Error:", error);
    res.status(500).json({ message: "Server error" });
  }
};