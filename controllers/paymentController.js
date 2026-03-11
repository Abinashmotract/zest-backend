const axios = require("axios");
const Order = require("../models/orderModel");
const Payment = require("../models/paymentModel");
const { 
  CLOVER_MERCHANT_ID,
  CLOVER_API_TOKEN
} = require("../config/clover");

exports.createCloverCheckout = async (req, res) => {
  try {
    console.log("===== CLOVER CHECKOUT START =====");

    const { orderId } = req.body;
    const order = await Order.findById(orderId);

    if (!order) 
      return res.status(404).json({ message: "Order not found" });

    // Ensure amount exists
    const amount = order.finalAmount || order.totalAmount;
    if (!amount) 
      return res.status(400).json({ message: "Order amount missing" });

    // Build lineItems exactly as per Clover docs
    const lineItems = order.items.map(item => ({
      note: item.serviceName || "Service Item",
      name: item.serviceName || "Service Item",
      price: Math.round(item.pricePerPiece * 100), // in pence
      unitQty: item.quantity
    }));

    // Payload exactly matching Clover documentation
    const payload = {
      customer: {}, 
      shoppingCart: {
        lineItems
      },
      successUrl: "http://16.16.150.50:7070/payment-success",
      cancelUrl: "http://16.16.150.50:7070/payment-cancel"
    };

    console.log("Payload being sent:", JSON.stringify(payload, null, 2));

    // ✅ Official sandbox endpoint from Clover docs
    const response = await axios.post(
      "https://apisandbox.dev.clover.com/invoicingcheckoutservice/v1/checkouts",
      payload,
      {
        headers: {
          "Authorization": `Bearer ${CLOVER_API_TOKEN}`,
          "X-Clover-Merchant-Id": CLOVER_MERCHANT_ID,
          "Content-Type": "application/json",
          "Accept": "application/json"
        }
      }
    );

    console.log("Clover Response:", JSON.stringify(response.data, null, 2));

    // Extract response fields from docs
    const checkoutUrl = response.data.href;
    const checkoutId = response.data.checkoutSessionId;

    // Store Clover session id
    await Payment.findOneAndUpdate(
      { orderId },
      { cloverCheckoutId: checkoutId }
    );

    console.log("===== CLOVER CHECKOUT SUCCESS =====");

    return res.json({
      message: "Clover checkout created successfully",
      checkoutUrl
    });

  } catch (error) {
    console.log("===== CLOVER CHECKOUT FAILED =====");
    console.log(error.response?.data || error.message);

    return res.status(500).json({
      message: "Clover checkout creation failed",
      error: error.response?.data || error.message
    });
  }
};
