const express = require("express");
const router = express.Router();
const verifyToken = require("../middleware/verifyAuthToken");
const {
    addToCart,
    getCart,
    updateQuantity,
    removeItem,
    clearCart
} = require("../controllers/cartController");

router.post("/add", addToCart);
// router.post("/add", verifyToken(['user']), addToCart);
router.get("/getCart", verifyToken(['user']), getCart);
router.put("/updateQuantity", verifyToken(['user']), updateQuantity);
router.delete("/removeItem", verifyToken(['user']), removeItem);
router.delete("/clearCart", verifyToken(['user']), clearCart);

module.exports = router;
