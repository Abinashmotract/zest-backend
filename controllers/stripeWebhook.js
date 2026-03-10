// const stripe = require("../config/stripe");
// const Payment = require("../models/paymentModel");
// const Order = require("../models/orderModel");

// exports.stripeWebhook = async (req, res) => {

//   const sig = req.headers["stripe-signature"];

//   let event;

//   try {

//     event = stripe.webhooks.constructEvent(
//       req.body,
//       sig,
//       process.env.STRIPE_WEBHOOK_SECRET
//     );

//   } catch (err) {

//     console.log("Webhook error:", err.message);

//     return res.status(400).send(`Webhook Error: ${err.message}`);
//   }

//   /*
//   ====================================
//   PAYMENT SUCCESS EVENT
//   ====================================
//   */

//   if (event.type === "checkout.session.completed") {

//     const session = event.data.object;

//     const stripeSessionId = session.id;
//     const paymentIntentId = session.payment_intent;

//     try {

//       const payment = await Payment.findOne({
//         stripeSessionId
//       });

//       if (!payment) return res.status(404).send("Payment not found");

//       payment.paymentStatus = "completed";
//       payment.paidAmount = payment.amount;
//       payment.dueAmount = 0;
//       payment.stripePaymentIntentId = paymentIntentId;

//       await payment.save();

//       await Order.findByIdAndUpdate(
//         payment.orderId,
//         {
//           paymentStatus: "paid"
//         }
//       );

//       console.log("Payment updated successfully");

//     } catch (error) {

//       console.log("Webhook DB update error", error);

//     }

//   }

//   res.json({ received: true });

// };

const getStripe = require("../config/stripe");
const { getSecret } = require("../config/secrets");

const Payment = require("../models/paymentModel");
const Order = require("../models/orderModel");
const Cart = require("../models/cartModel");

exports.stripeWebhook = async (req, res) => {
  const stripe = getStripe();

  const sig = req.headers["stripe-signature"];

  let stripeSessionId;
  let paymentIntentId = null;

  try {
    /*
    ====================================
    REAL STRIPE WEBHOOK
    ====================================
    */

    if (sig) {
      const webhookSecret = getSecret("STRIPE_WEBHOOK_SECRET");

      const event = stripe.webhooks.constructEvent(
        req.body,
        sig,
        webhookSecret,
      );

      if (event.type === "checkout.session.completed") {
        const session = event.data.object;

        stripeSessionId = session.id;
        paymentIntentId = session.payment_intent;
      }
    } else {
      /*
      ====================================
      POSTMAN MANUAL TEST
      ====================================
      */

      console.log("⚠️ Manual webhook test detected");

      stripeSessionId = req.body.stripeSessionId;

      if (!stripeSessionId) {
        return res.status(400).json({
          message: "stripeSessionId required",
        });
      }
    }

    /*
    ====================================
    UPDATE DATABASE
    ====================================
    */

    const payment = await Payment.findOne({ stripeSessionId });

    if (!payment) {
      return res.status(404).json({
        message: "Payment record not found",
      });
    }

    payment.paymentStatus = "completed";
    payment.paidAmount = payment.amount;
    payment.dueAmount = 0;

    if (paymentIntentId) {
      payment.stripePaymentIntentId = paymentIntentId;
    }

    await payment.save();

    await Order.findByIdAndUpdate(payment.orderId, { paymentStatus: "paid" });

    /*
====================================
CLEAR USER CART AFTER PAYMENT SUCCESS
====================================
*/

    await Cart.updateOne(
      { userId: payment.userId },
      {
        $set: {
          items: [],
          appliedCoupon: null,
          discountAmount: 0,
        },
      },
    );

    console.log("✅ Payment + Order updated successfully");

    return res.json({
      message: "Payment updated successfully",
    });
  } catch (error) {
    console.error("❌ Webhook error:", error);

    return res.status(500).json({
      message: "Webhook processing failed",
    });
  }
};
