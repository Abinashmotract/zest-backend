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

exports.stripeWebhook = async (req, res) => {

  const stripe = getStripe();

  const sig = req.headers["stripe-signature"];

  let event;

  try {

    const webhookSecret = getSecret("STRIPE_WEBHOOK_SECRET");

    event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      webhookSecret
    );

  } catch (err) {

    console.error("❌ Stripe Webhook Error:", err.message);

    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  /*
  ====================================
  PAYMENT SUCCESS EVENT
  ====================================
  */

  if (event.type === "checkout.session.completed") {

    const session = event.data.object;

    const stripeSessionId = session.id;
    const paymentIntentId = session.payment_intent;

    try {

      const payment = await Payment.findOne({ stripeSessionId });

      if (!payment) {
        console.log("⚠️ Payment record not found for session:", stripeSessionId);
        return res.status(200).json({ received: true });
      }

      payment.paymentStatus = "completed";
      payment.paidAmount = payment.amount;
      payment.dueAmount = 0;
      payment.stripePaymentIntentId = paymentIntentId;

      await payment.save();

      await Order.findByIdAndUpdate(
        payment.orderId,
        {
          paymentStatus: "paid"
        }
      );

      console.log("✅ Payment + Order updated successfully");

    } catch (error) {

      console.error("❌ Webhook DB update error:", error);

    }

  }

  res.json({ received: true });

};