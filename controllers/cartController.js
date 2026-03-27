const jwt = require("jsonwebtoken");
const Cart = require("../models/cartModel");
const SubCategory = require("../models/subCategoryModel");
const Coupon = require("../models/couponModel");
const mongoose = require("mongoose");
const { getSecret } = require("../config/secrets");

exports.addToCart = async (req, res) => {
  try {
    const guestSessionId = req.headers["x-guest-session-id"];
    let userId = null;

    // ✅ Try token if present
    const authHeader = req.headers.authorization;

 if (!guestSessionId) {
      if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({ message: "Token required or provide guest session id" });
      }

      const token = authHeader.split(" ")[1];

      // ✅ FIX: no await
      const JWT_SECRET = getSecret("JWT_SECRET");

      const decoded = jwt.verify(token, JWT_SECRET);
      userId = decoded.userId || decoded.id;
    }

    const { subCategoryId, serviceId, quantity } = req.body;

    if (!subCategoryId || !serviceId) {
      return res.status(400).json({ message: "subCategoryId and serviceId are required" });
    }

    if (!mongoose.Types.ObjectId.isValid(subCategoryId) || !mongoose.Types.ObjectId.isValid(serviceId)) {
      return res.status(400).json({ message: "Invalid subCategoryId or serviceId" });
    }

    const subCategory = await SubCategory.findById(subCategoryId);
    if (!subCategory) {
      return res.status(404).json({ message: "SubCategory not found" });
    }

    const service = subCategory.services.id(serviceId);
    if (!service) {
      return res.status(404).json({ message: "Service not found in this SubCategory" });
    }

    // ✅ Find cart (guest OR user)
    let cart;

    if (guestSessionId) {
      cart = await Cart.findOne({ guestSessionId });
    } else {
      cart = await Cart.findOne({ userId });
    }

    const qty = Number(quantity) || 1;

    if (!cart) {
      cart = new Cart({
        userId: userId || null,
        guestSessionId: guestSessionId || null,
        items: [{ subCategoryId, serviceId, quantity: qty }]
      });
    } else {
      const existingItem = cart.items.find(
        item =>
          item.subCategoryId.toString() === subCategoryId &&
          item.serviceId.toString() === serviceId
      );

      if (existingItem) {
        existingItem.quantity += qty;
      } else {
        cart.items.push({ subCategoryId, serviceId, quantity: qty });
      }
    }
    cart.appliedCoupon = null;
    cart.discountAmount = 0;

    await cart.save();

    res.status(200).json({
      message: "Added to cart successfully",
      cart
    });

  } catch (error) {
    console.error("Add To Cart Error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// reuse everywhere
const getUserOrGuest = (req) => {
  const guestSessionId = req.headers["x-guest-session-id"];
  const authHeader = req.headers.authorization;

  let userId = null;

  if (!guestSessionId) {
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return { error: "Token required or provide guest session id" };
    }

    const token = authHeader.split(" ")[1];
    const JWT_SECRET = getSecret("JWT_SECRET");
    const decoded = jwt.verify(token, JWT_SECRET);

    userId = decoded.userId || decoded.id;
  }

  return { userId, guestSessionId };
};

exports.getCart = async (req, res) => {
  try {
    const { userId, guestSessionId, error } = getUserOrGuest(req);

    if (error) {
      return res.status(401).json({
        success: false,
        message: error
      });
    }

    const query = guestSessionId ? { guestSessionId } : { userId };

    const cart = await Cart.findOne(query)
      .populate({
        path: "items.subCategoryId",
        select: "subCategoryName profileImage services"
      });

    if (!cart || cart.items.length === 0) {
      return res.status(200).json({
        success: true,
        message: "Cart is empty",
        data: {
          cart: [],
          totalAmount: 0,
          discountAmount: 0,
          finalAmount: 0
        }
      });
    }

    let totalAmount = 0;

    const cartItems = cart.items.map(item => {
      const subCat = item.subCategoryId;
      const service = subCat?.services?.id(item.serviceId);

      if (service) {
        totalAmount += service.pricePerPiece * item.quantity;
      }

      return {
        cartItemId: item._id,
        subCategoryId: subCat?._id,
        subCategoryName: subCat?.subCategoryName,
        serviceId: service?._id,
        serviceName: service?.serviceName,
        pricePerPiece: service?.pricePerPiece,
        estimatedDeliveryTime: service?.estimatedDeliveryTime,
        quantity: item.quantity,
        image: subCat?.profileImage || null
      };
    });

    const discountAmount = cart.discountAmount || 0;
    const finalAmount = totalAmount - discountAmount;

    return res.status(200).json({
      success: true,
      message: "Cart fetched successfully",
      data: {
        cart: cartItems,
        totalAmount,
        discountAmount,
        finalAmount
      }
    });

  } catch (error) {
    console.error("Get Cart Error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong",
      error: error.message
    });
  }
};

exports.updateQuantity = async (req, res) => {
  try {
    const { userId, guestSessionId, error } = getUserOrGuest(req);
    if (error) return res.status(401).json({ message: error });

    const { subCategoryId, serviceId, quantity } = req.body;

    if (!subCategoryId || !serviceId || quantity < 1) {
      return res.status(400).json({ message: "Invalid data" });
    }

    const query = guestSessionId ? { guestSessionId } : { userId };
    const cart = await Cart.findOne(query);

    if (!cart) return res.status(404).json({ message: "Cart not found" });

    const item = cart.items.find(
      i =>
        i.subCategoryId.toString() === subCategoryId &&
        i.serviceId.toString() === serviceId
    );

    if (!item) return res.status(404).json({ message: "Item not found" });

    item.quantity = Number(quantity);

    cart.appliedCoupon = null;
    cart.discountAmount = 0;

    await cart.save();

    res.status(200).json({ message: "Quantity updated", cart });

  } catch (error) {
    console.error("Update Error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

exports.removeItem = async (req, res) => {
  try {
    const { userId, guestSessionId, error } = getUserOrGuest(req);
    if (error) return res.status(401).json({ message: error });

    const { subCategoryId, serviceId } = req.body;

    const query = guestSessionId ? { guestSessionId } : { userId };
    const cart = await Cart.findOne(query);

    if (!cart) return res.status(404).json({ message: "Cart not found" });

    cart.items = cart.items.filter(
      i =>
        !(i.subCategoryId.toString() === subCategoryId &&
          i.serviceId.toString() === serviceId)
    );

    cart.appliedCoupon = null;
    cart.discountAmount = 0;

    await cart.save();

    res.status(200).json({ message: "Item removed", cart });

  } catch (error) {
    console.error("Remove Error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

exports.clearCart = async (req, res) => {
  try {
    const { userId, guestSessionId, error } = getUserOrGuest(req);
    if (error) return res.status(401).json({ message: error });

    const query = guestSessionId ? { guestSessionId } : { userId };

    await Cart.findOneAndDelete(query);

    res.status(200).json({ message: "Cart cleared" });

  } catch (error) {
    console.error("Clear Error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// exports.addToCart = async (req, res) => {
//   try {
//     const userId = req.user._id;
//     const { subCategoryId, serviceId, quantity } = req.body;

//     if (!subCategoryId || !serviceId) {
//       return res.status(400).json({ message: "subCategoryId and serviceId are required" });
//     }

//     if (!mongoose.Types.ObjectId.isValid(subCategoryId) || !mongoose.Types.ObjectId.isValid(serviceId)) {
//       return res.status(400).json({ message: "Invalid subCategoryId or serviceId" });
//     }

//     const subCategory = await SubCategory.findById(subCategoryId);
//     if (!subCategory) {
//       return res.status(404).json({ message: "SubCategory not found" });
//     }

//     const service = subCategory.services.id(serviceId);
//     if (!service) {
//       return res.status(404).json({ message: "Service not found in this SubCategory" });
//     }

//     let cart = await Cart.findOne({ userId });

//     const qty = Number(quantity) || 1;

//     if (!cart) {
//       cart = new Cart({
//         userId,
//         items: [{ subCategoryId, serviceId, quantity: qty }]
//       });
//     } else {
//       const existingItem = cart.items.find(
//         item =>
//           item.subCategoryId.toString() === subCategoryId &&
//           item.serviceId.toString() === serviceId
//       );

//       if (existingItem) {
//         existingItem.quantity += qty;
//       } else {
//         cart.items.push({ subCategoryId, serviceId, quantity: qty });
//       }
//     }
//     cart.appliedCoupon = null;
//     cart.discountAmount = 0;

//     await cart.save();

//     res.status(200).json({
//       message: "Added to cart successfully",
//       cart
//     });

//   } catch (error) {
//     console.error("Add To Cart Error:", error);
//     res.status(500).json({ message: "Server error" });
//   }
// };

// exports.getCart = async (req, res) => {
//   try {
//     const userId = req.user._id;

//     const cart = await Cart.findOne({ userId })
//       .populate({
//         path: "items.subCategoryId",
//         select: "subCategoryName profileImage services"
//       });

//     if (!cart || cart.items.length === 0) {
//       return res.status(200).json({
//         message: "Cart is empty",
//         cart: [],
//         totalAmount: 0,
//         discountAmount: 0,
//         finalAmount: 0
//       });
//     }

//     let totalAmount = 0;

//     const cartItems = cart.items.map(item => {
//       const subCat = item.subCategoryId; 
//       const service = subCat?.services?.id(item.serviceId);

//       if (service) {
//         totalAmount += service.pricePerPiece * item.quantity;
//       }

//       return {
//         cartItemId: item._id,
//         subCategoryId: subCat?._id,
//         subCategoryName: subCat?.subCategoryName,
//         serviceId: service?._id,
//         serviceName: service?.serviceName,
//         pricePerPiece: service?.pricePerPiece,
//         estimatedDeliveryTime: service?.estimatedDeliveryTime,
//         quantity: item.quantity,
//         image: subCat?.profileImage || null
//       };
//     });

//     const discountAmount = cart.discountAmount || 0;
//     const finalAmount = totalAmount - discountAmount;

//     return res.status(200).json({
//       cart: cartItems,
//       totalAmount,
//       discountAmount,
//       finalAmount
//     });

//   } catch (error) {
//     console.error("Get Cart Error:", error);
//     return res.status(500).json({ message: "Server error" });
//   }
// };

// exports.updateQuantity = async (req, res) => {
//   try {
//     const userId = req.user._id;
//     const { subCategoryId, serviceId, quantity } = req.body;

//     if (!subCategoryId || !serviceId || quantity < 1) {
//       return res.status(400).json({ message: "subCategoryId, serviceId and valid quantity required" });
//     }

//     const cart = await Cart.findOne({ userId });
//     if (!cart) return res.status(404).json({ message: "Cart not found" });

//     const item = cart.items.find(
//       item =>
//         item.subCategoryId.toString() === subCategoryId &&
//         item.serviceId.toString() === serviceId
//     );

//     if (!item) return res.status(404).json({ message: "Item not found in cart" });

//     item.quantity = Number(quantity);
    
//     cart.appliedCoupon = null;
//     cart.discountAmount = 0;

//     await cart.save();

//     res.status(200).json({
//       message: "Quantity updated successfully",
//       cart
//     });

//   } catch (error) {
//     console.error("Update Quantity Error:", error);
//     res.status(500).json({ message: "Server error" });
//   }
// };

// exports.removeItem = async (req, res) => {
//   try {
//     const userId = req.user._id;
//     const { subCategoryId, serviceId } = req.body;

//     if (!subCategoryId || !serviceId) {
//       return res.status(400).json({ message: "subCategoryId and serviceId required" });
//     }

//     const cart = await Cart.findOne({ userId });
//     if (!cart) return res.status(404).json({ message: "Cart not found" });

//     cart.items = cart.items.filter(
//       item =>
//         !(item.subCategoryId.toString() === subCategoryId &&
//           item.serviceId.toString() === serviceId)
//     );

//     cart.appliedCoupon = null;
//     cart.discountAmount = 0;

//     await cart.save();

//     res.status(200).json({
//       message: "Item removed successfully",
//       cart
//     });

//   } catch (error) {
//     console.error("Remove Item Error:", error);
//     res.status(500).json({ message: "Server error" });
//   }
// };

// exports.clearCart = async (req, res) => {
//   try {
//     const userId = req.user._id;

//     await Cart.findOneAndDelete({ userId });

//     res.status(200).json({ message: "Cart cleared successfully" });

//   } catch (error) {
//     console.error("Clear Cart Error:", error);
//     res.status(500).json({ message: "Server error" });
//   }
// };
