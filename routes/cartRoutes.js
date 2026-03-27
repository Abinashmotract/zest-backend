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
router.get("/getCart", getCart);
router.put("/updateQuantity", updateQuantity);
router.delete("/removeItem", removeItem);
router.delete("/clearCart", clearCart);

module.exports = router;
