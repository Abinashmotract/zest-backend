const Order = require("../models/orderModel");
const Cart = require("../models/cartModel");
const Payment = require("../models/paymentModel");
const Task = require("../models/taskModel");
const Employee = require("../models/employeeModel");
const Coupon = require("../models/couponModel");
const generateInvoicePDF = require("../utils/generateInvoicePDF");
const sendInvoiceEmail = require("../utils/sendInvoiceEmail");
const path = require("path");
const {
  sendUserNotification,
  sendEmployeeNotification,
} = require("../utils/notificationService");

const { sendAdminNotification } = require("../utils/adminNotificationService");

// exports.bookPickup = async (req, res) => {
//   try {
//     const {
//       userId,
//       pickupAddressId,
//       deliveryAddressId,
//       scheduledPickupDate,
//       scheduledPickupTimeSlot,
//     } = req.body;

//     const cart = await Cart.findOne({ userId }).populate(
//       "selectedCategories.categoryId"
//     );

//     if (!cart || cart.selectedCategories.length === 0) {
//       return res.status(400).json({ message: "Cart is empty" });
//     }

//     const items = cart.selectedCategories.map((item) => ({
//       categoryId: item.categoryId._id,
//       quantity: item.quantity,
//       pricePerPiece: item.categoryId.pricePerPiece,
//       totalPrice: item.categoryId.pricePerPiece * item.quantity,
//     }));

//     const totalAmount = items.reduce(
//       (sum, item) => sum + item.totalPrice,
//       0
//     );

//     let finalAmount = totalAmount;
//     let discountAmount = 0;
//     let appliedCoupon = null;

//     if (cart.appliedCoupon && cart.discountAmount > 0) {
//       discountAmount = cart.discountAmount;
//       finalAmount = Math.max(totalAmount - discountAmount, 0);
//       appliedCoupon = cart.appliedCoupon;
//     }

//     const order = await Order.create({
//       userId,
//       items,
//       totalAmount,
//       finalAmount,
//       pickupAddress: pickupAddressId,
//       deliveryAddress: deliveryAddressId,
//       scheduledPickupDate,
//       scheduledPickupTimeSlot,
//       paymentMethod: "cash-on-delivery",
//       paymentStatus: "pending",
//       orderStatus: "pickup-scheduled",
//     });

//     await Payment.create({
//       userId,
//       orderId: order._id,
//       amount: finalAmount,
//       paidAmount: 0,
//       dueAmount: finalAmount,
//       paymentMethod: "cash-on-delivery",
//       paymentStatus: "pending",
//       invoiceNumber: `TEMP-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
//     });

//     if (appliedCoupon) {
//       await Coupon.findByIdAndUpdate(appliedCoupon, {
//         $addToSet: { usedBy: userId },
//         $inc: { usageCount: 1 },
//       });
//     }

//     await Cart.findOneAndUpdate(
//       { userId },
//       {
//         selectedCategories: [],
//         appliedCoupon: null,
//         discountAmount: 0,
//       }
//     );

//     await sendUserNotification({
//       receiverId: userId,
//       title: "Pickup Scheduled Successfully",
//       body: "Your pickup has been scheduled and is currently in process.",
//       notificationType: "PICKUP_SCHEDULED",
//       orderId: order._id,
//     });

//     await sendAdminNotification({
//       title: "New Order",
//       body: "A new order has been scheduled for Pickup",
//       notificationType: "ORDER_RECEIVED",
//     });

//     return res.status(201).json({
//       message: "Pickup booked successfully",
//       order,
//     });
//   } catch (error) {
//     console.error("Error booking pickup:", error);
//     res.status(500).json({
//       message: "Internal Server Error",
//       error,
//     });
//   }
// };

// exports.bookPickup = async (req, res) => {
//   try {
//     const {
//       userId,
//       pickupAddressId,
//       deliveryAddressId,
//       scheduledPickupDate,
//       scheduledPickupTimeSlot,
//     } = req.body;

//     const cart = await Cart.findOne({ userId })
//       .populate("items.subCategoryId");

//     if (!cart || cart.items.length === 0) {
//       return res.status(400).json({ message: "Cart is empty" });
//     }

//     const items = cart.items.map((item) => {

//       const service = item.subCategoryId.services.find(
//         (s) => s._id.toString() === item.serviceId.toString()
//       );

//       if (!service) {
//         throw new Error("Service not found");
//       }

//       return {
//         subCategoryId: item.subCategoryId._id,
//         serviceId: service._id,
//         serviceName: service.serviceName,
//         pricePerPiece: service.pricePerPiece,
//         quantity: item.quantity,
//         totalPrice: service.pricePerPiece * item.quantity,
//         estimatedDeliveryTime: service.estimatedDeliveryTime
//       };
//     });

//     const totalAmount = items.reduce(
//       (sum, item) => sum + item.totalPrice,
//       0
//     );

//     let finalAmount = totalAmount;
//     let discountAmount = 0;
//     let appliedCoupon = null;

//     if (cart.appliedCoupon && cart.discountAmount > 0) {
//       discountAmount = cart.discountAmount;
//       finalAmount = Math.max(totalAmount - discountAmount, 0);
//       appliedCoupon = cart.appliedCoupon;
//     }

//     const order = await Order.create({
//       userId,
//       items,
//       totalAmount,
//       discountAmount,
//       finalAmount,
//       appliedCoupon,
//       pickupAddress: pickupAddressId,
//       deliveryAddress: deliveryAddressId,
//       scheduledPickupDate,
//       scheduledPickupTimeSlot,
//       paymentMethod: "cash-on-delivery",
//       paymentStatus: "pending",
//       orderStatus: "pickup-scheduled",
//     });

//     await Payment.create({
//       userId,
//       orderId: order._id,
//       amount: finalAmount,
//       paidAmount: 0,
//       dueAmount: finalAmount,
//       paymentMethod: "cash-on-delivery",
//       paymentStatus: "pending",
//       invoiceNumber: `TEMP-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
//     });

//     if (appliedCoupon) {
//       await Coupon.findByIdAndUpdate(appliedCoupon, {
//         $addToSet: { usedBy: userId },
//         $inc: { usageCount: 1 },
//       });
//     }

//     await Cart.findOneAndUpdate(
//       { userId },
//       {
//         items: [],
//         appliedCoupon: null,
//         discountAmount: 0,
//       }
//     );

//     await sendUserNotification({
//       receiverId: userId,
//       title: "Pickup Scheduled Successfully",
//       body: "Your pickup has been scheduled and is currently in process.",
//       notificationType: "PICKUP_SCHEDULED",
//       orderId: order._id,
//     });

//     await sendAdminNotification({
//       title: "New Order",
//       body: "A new order has been scheduled for Pickup",
//       notificationType: "ORDER_RECEIVED",
//     });

//     return res.status(201).json({
//       message: "Pickup booked successfully",
//       order,
//     });

//   } catch (error) {
//     console.error("Error booking pickup:", error);
//     res.status(500).json({
//       message: "Internal Server Error",
//       error,
//     });
//   }
// };

const getStripe = require("../config/stripe");
const stripe = getStripe();

exports.bookPickup = async (req, res) => {
  try {
    const {
      userId,
      pickupAddressId,
      deliveryAddressId,
      scheduledPickupDate,
      scheduledPickupTimeSlot,
      paymentType, // cod OR prepaid
    } = req.body;

    const cart = await Cart.findOne({ userId }).populate("items.subCategoryId");

    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ message: "Cart is empty" });
    }

    const items = cart.items.map((item) => {
      const service = item.subCategoryId.services.find(
        (s) => s._id.toString() === item.serviceId.toString(),
      );

      if (!service) throw new Error("Service not found");

      return {
        subCategoryId: item.subCategoryId._id,
        serviceId: service._id,
        serviceName: service.serviceName,
        pricePerPiece: service.pricePerPiece,
        quantity: item.quantity,
        totalPrice: service.pricePerPiece * item.quantity,
        estimatedDeliveryTime: service.estimatedDeliveryTime,
      };
    });

    const totalAmount = items.reduce((sum, item) => sum + item.totalPrice, 0);

    let finalAmount = totalAmount;
    let discountAmount = 0;
    let appliedCoupon = null;

    if (cart.appliedCoupon && cart.discountAmount > 0) {
      discountAmount = cart.discountAmount;
      finalAmount = Math.max(totalAmount - discountAmount, 0);
      appliedCoupon = cart.appliedCoupon;
    }

    let paymentMethod = "cash-on-delivery";

    if (
      paymentType === "prepaid" ||
      paymentType === "credit-card" ||
      paymentType === "card"
    ) {
      paymentMethod = "prepaid";
    }

    const order = await Order.create({
      userId,
      items,
      totalAmount,
      discountAmount,
      finalAmount,
      appliedCoupon,
      pickupAddress: pickupAddressId,
      deliveryAddress: deliveryAddressId,
      scheduledPickupDate,
      scheduledPickupTimeSlot,
      paymentMethod,
      paymentStatus: "pending",
      orderStatus: "pickup-scheduled",
    });

    const payment = await Payment.create({
      userId,
      orderId: order._id,
      amount: finalAmount,
      paidAmount: 0,
      dueAmount: finalAmount,
      paymentMethod:
        paymentMethod === "prepaid" ? "credit-card" : "cash-on-delivery",
      paymentStatus: "pending",
      invoiceNumber: `TEMP-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
    });

    /*
    ==================================
    CASH ON DELIVERY FLOW (same)
    ==================================
    */

    // if (paymentType === "cod") {
    //   await Cart.findOneAndUpdate(
    //     { userId },
    //     { items: [], appliedCoupon: null, discountAmount: 0 },
    //   );

    //   return res.status(201).json({
    //     message: "Pickup booked successfully (COD)",
    //     order,
    //   });
    // }

    if (paymentType === "cod" || paymentType === "cash-on-delivery") {
      // clear cart for this user
      await Cart.updateOne(
        { userId },
        {
          $set: {
            items: [],
            appliedCoupon: null,
            discountAmount: 0,
          },
        },
      );

      return res.status(201).json({
        message: "Pickup booked successfully (COD)",
        paymentType: "cash-on-delivery",
        orderId: order._id,
        order,
      });
    }

    /*
    ==================================
    PREPAID FLOW (Stripe)
    ==================================
    */

    const line_items = items.map((item) => ({
      price_data: {
        currency: "usd",
        product_data: {
          name: item.serviceName,
        },
        unit_amount: Math.round(item.pricePerPiece * 100),
      },
      quantity: item.quantity,
    }));

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      line_items,
      mode: "payment",

      success_url: `https://yourfrontend.com/payment-success?orderId=${order._id}`,
      cancel_url: `https://yourfrontend.com/payment-cancel?orderId=${order._id}`,
    });

    payment.stripeSessionId = session.id;
    await payment.save();

    return res.status(200).json({
      message: "Stripe payment session created",
      paymentType,
      paymentUrl: session.url,
      orderId: order._id,
      stripeSessionId: session.id,
    });
  } catch (error) {
    console.error("Error booking pickup:", error);

    res.status(500).json({
      message: "Internal Server Error",
      error,
    });
  }
};

exports.updateOrderPricing = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { updatedAmount, updatedBy } = req.body;

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    if (
      order.orderStatus === "delivered" ||
      order.orderStatus === "cancelled"
    ) {
      return res.status(400).json({
        message: "Cannot update pricing for delivered or cancelled orders",
      });
    }

    order.priceHistory.push({
      previousAmount: order.finalAmount,
      updatedAmount: updatedAmount,
      updatedAt: new Date(),
    });

    order.finalAmount = updatedAmount;
    order.adminUpdated = true;

    await order.save();

    const payment = await Payment.findOne({ orderId });
    if (payment) {
      payment.amount = updatedAmount;
      payment.dueAmount = updatedAmount - payment.paidAmount;
      await payment.save();
    }

    await sendUserNotification({
      receiverId: order.userId,
      title: "Order Price Updated",
      body: `The final amount for your order #${order._id} has been updated to ₹${updatedAmount}. Please contact support for any issues.`,
      notificationType: "ORDER_PRICE_UPDATED",
      orderId: order._id,
    });

    await sendAdminNotification({
      title: "Order Price Updated",
      body: `The final amount for order has been updated`,
      notificationType: "ORDER_UPDATED",
    });

    res.status(200).json({
      success: true,
      message: "Order pricing updated successfully",
      order,
    });
  } catch (error) {
    console.error("Error updating order pricing:", error);
    res
      .status(500)
      .json({ success: false, message: "Internal Server Error", error });
  }
};

exports.processPayment = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { paidAmount, paymentMethod, note, isPartial = false } = req.body;

    const order = await Order.findById(orderId)
      .populate("userId")
      .populate("items.categoryId");

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    const payment = await Payment.findOne({ orderId });
    if (!payment) {
      return res.status(404).json({ message: "Payment record not found" });
    }

    const finalAmount = order.finalAmount || order.totalAmount;
    const maxAllowedPayment = finalAmount - payment.paidAmount;

    if (paidAmount <= 0) {
      return res.status(400).json({
        message: "Payment amount must be greater than 0",
      });
    }

    if (paidAmount > maxAllowedPayment) {
      return res.status(400).json({
        message: `Payment amount exceeds due amount. Maximum allowed: ${maxAllowedPayment}`,
      });
    }
    const newPaidAmount = payment.paidAmount + paidAmount;
    const newDueAmount = finalAmount - newPaidAmount;

    payment.paidAmount = newPaidAmount;
    payment.dueAmount = newDueAmount;
    payment.isPartial = isPartial || newDueAmount > 0;

    const transactionId = `TXN-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    payment.payments.push({
      paid: paidAmount,
      paymentMethod: paymentMethod,
      paymentStatus: "completed",
      paidAt: new Date(),
      transactionId: transactionId,
      note: note || "",
    });

    if (newDueAmount === 0) {
      payment.paymentStatus = "completed";
      order.paymentStatus = "paid";
    } else if (newPaidAmount > 0) {
      payment.paymentStatus = "partial";
      order.paymentStatus = "partial";
    }

    await payment.save();
    await order.save();

    if (newDueAmount === 0) {
      const invoiceNumber = `INV-${Date.now()}`;
      const filePath = await generateInvoicePDF(order, order.userId, payment);

      const baseUrl = `${req.protocol}://${req.get("host")}`;
      const invoiceUrl = `${baseUrl}/invoices/${path.basename(filePath)}`;

      payment.invoiceUrl = invoiceUrl;
      payment.invoiceNumber = invoiceNumber;
      await payment.save();

      order.invoiceUrl = invoiceUrl;
      await order.save();

      try {
        await sendInvoiceEmail(order.userId.email, invoiceUrl);
        console.log("Invoice email sent to:", order.userId.email);
      } catch (emailError) {
        console.error("Failed to send invoice email:", emailError);
      }
    }

    res.status(200).json({
      success: true,
      message: `Payment processed successfully. Paid: ${paidAmount}, Due: ${newDueAmount}`,
      payment: {
        totalAmount: finalAmount,
        paidAmount: newPaidAmount,
        dueAmount: newDueAmount,
        paymentStatus: payment.paymentStatus,
        isPartial: payment.isPartial,
        transactionId: transactionId,
      },
      order,
    });
  } catch (error) {
    console.error("Error processing payment:", error);
    res
      .status(500)
      .json({ success: false, message: "Internal Server Error", error });
  }
};

exports.assignEmployeePickup = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { employeeId } = req.body;

    const order = await Order.findById(orderId);
    if (!order) {
      return res
        .status(404)
        .json({ success: false, message: "Order not found" });
    }

    const employee = await Employee.findById(employeeId);
    if (!employee) {
      return res
        .status(404)
        .json({ success: false, message: "Employee not found" });
    }

    if (!order.pickupAddress) {
      return res.status(400).json({
        success: false,
        message: "Pickup cannot be assigned. This is an offline order.",
      });
    }

    if (!order.scheduledPickupDate || !order.scheduledPickupTimeSlot) {
      return res.status(400).json({
        success: false,
        message: "Order must have scheduled pickup date and time slot",
      });
    }

    let reassigned = false;

    if (order.pickupEmployee && order.pickupTaskId) {
      await Task.findByIdAndUpdate(order.pickupTaskId, {
        employeeId,
        status: "pending",
      });

      order.pickupEmployee = employeeId;
      await order.save();

      reassigned = true;
    } else {
      const pickupTask = await Task.create({
        orderId: order._id,
        employeeId,
        pickupAddress: order.pickupAddress,
        deliveryAddress: order.deliveryAddress,
        taskType: "pickup",
        scheduledDate: order.scheduledPickupDate,
        timeSlot: order.scheduledPickupTimeSlot,
      });

      order.pickupEmployee = employeeId;
      order.pickupTaskId = pickupTask._id;
      await order.save();
    }

    await sendEmployeeNotification({
      receiverId: employee._id,
      title: reassigned ? "Pickup Reassigned" : "New Pickup Assigned",
      body: `You have been assigned a pickup for Order #${order._id} on ${order.scheduledPickupDate} (${order.scheduledPickupTimeSlot}).`,
      notificationType: reassigned ? "PICKUP_REASSIGNED" : "PICKUP_ASSIGNED",
      orderId: order._id,
    });

    await sendUserNotification({
      receiverId: order.userId,
      title: "Pickup Executive Assigned",
      body: `Your pickup has been assigned to ${employee.fullName}. Pickup is scheduled for ${order.scheduledPickupDate} (${order.scheduledPickupTimeSlot}).`,
      notificationType: "PICKUP_EXECUTIVE_ASSIGNED",
      orderId: order._id,
    });

    await sendAdminNotification({
      title: reassigned ? "Pickup Reassigned" : "Pickup Assigned",
      body: reassigned
        ? `Pickup for order #${order._id} has been reassigned to ${employee.fullName}.`
        : `Pickup for order #${order._id} has been assigned to ${employee.fullName}.`,
      notificationType: reassigned ? "PICKUP_REASSIGNED" : "PICKUP_ASSIGNED",
    });

    return res.status(200).json({
      success: true,
      message: reassigned
        ? "Pickup employee reassigned successfully"
        : "Pickup employee assigned successfully",
      order,
      reassigned,
    });
  } catch (error) {
    console.error("Error assigning pickup employee:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
      error: error.message,
    });
  }
};

exports.assignDeliveryEmployee = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { employeeId, scheduledDate, timeSlot } = req.body;

    const order = await Order.findById(orderId);
    if (!order) {
      return res
        .status(404)
        .json({ success: false, message: "Order not found" });
    }

    const employee = await Employee.findById(employeeId);
    if (!employee) {
      return res
        .status(404)
        .json({ success: false, message: "Employee not found" });
    }

    if (!order.deliveryAddress) {
      return res.status(400).json({
        success: false,
        message:
          "Delivery cannot be assigned because deliveryAddress is missing.",
      });
    }

    let reassigned = false;

    const finalScheduledDate =
      scheduledDate || order.scheduledDeliveryDate || new Date();

    const finalTimeSlot =
      timeSlot || order.scheduledDeliveryTimeSlot || "9:00 AM - 6:00 PM";

    if (order.deliveryEmployee && order.deliveryTaskId) {
      await Task.findByIdAndUpdate(order.deliveryTaskId, {
        employeeId,
        status: "pending",
        scheduledDate: finalScheduledDate,
        timeSlot: finalTimeSlot,
      });

      order.deliveryEmployee = employeeId;
      await order.save();

      reassigned = true;
    } else {
      const deliveryTask = await Task.create({
        orderId: order._id,
        employeeId,
        pickupAddress: order.pickupAddress || null,
        deliveryAddress: order.deliveryAddress,
        taskType: "delivery",
        scheduledDate: finalScheduledDate,
        timeSlot: finalTimeSlot,
      });

      order.deliveryEmployee = employeeId;
      order.deliveryTaskId = deliveryTask._id;
      await order.save();
    }

    await sendEmployeeNotification({
      receiverId: employee._id,
      title: reassigned ? "Delivery Reassigned" : "New Delivery Assigned",
      body: `You have been assigned a delivery for Order on ${finalScheduledDate} (${finalTimeSlot}).`,
      notificationType: reassigned
        ? "DELIVERY_REASSIGNED"
        : "DELIVERY_ASSIGNED",
      orderId: order._id,
    });

    await sendUserNotification({
      receiverId: order.userId,
      title: "Delivery Executive Assigned",
      body: `Your order #${order._id} will be delivered by ${employee.fullName} on ${finalScheduledDate} (${finalTimeSlot}).`,
      notificationType: "DELIVERY_EXECUTIVE_ASSIGNED",
      orderId: order._id,
    });

    await sendAdminNotification({
      title: reassigned ? "Delivery Reassigned" : "Delivery Assigned",
      body: reassigned
        ? `Delivery for order #${order._id} has been reassigned to ${employee.fullName}.`
        : `Delivery for order #${order._id} has been assigned to ${employee.fullName}.`,
      notificationType: reassigned
        ? "DELIVERY_REASSIGNED"
        : "DELIVERY_ASSIGNED",
    });

    return res.status(200).json({
      success: true,
      message: reassigned
        ? "Delivery employee reassigned successfully"
        : "Delivery employee assigned successfully",
      order,
      reassigned,
    });
  } catch (error) {
    console.error("Error assigning delivery employee:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
      error: error.message,
    });
  }
};

exports.getOrderPaymentDetails = async (req, res) => {
  try {
    const { orderId } = req.params;

    const payment = await Payment.findOne({ orderId })
      .populate("userId", "fullName email phoneNumber")
      .populate("orderId", "totalAmount finalAmount orderStatus items")
      .populate({
        path: "orderId",
        populate: {
          path: "items.categoryId",
          select: "name pricePerPiece",
        },
      });

    if (!payment) {
      return res.status(404).json({ message: "Payment record not found" });
    }

    res.status(200).json({
      success: true,
      message: "Payment details retrieved successfully",
      payment,
    });
  } catch (error) {
    console.error("Error fetching payment details:", error);
    res
      .status(500)
      .json({ success: false, message: "Internal Server Error", error });
  }
};

exports.getOrderPricingHistory = async (req, res) => {
  try {
    const { orderId } = req.params;

    const order = await Order.findById(orderId).select(
      "priceHistory totalAmount finalAmount adminUpdated",
    );

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    let populated = order;
    try {
      populated = await order.populate(
        "priceHistory.updatedBy",
        "fullName email",
      );
    } catch (err) {
      console.warn("Populate skipped:", err.message);
    }

    res.status(200).json({
      success: true,
      message: "Pricing history retrieved successfully",
      pricingHistory: populated.priceHistory,
      currentPricing: {
        originalAmount: populated.totalAmount,
        finalAmount: populated.finalAmount,
        adminUpdated: populated.adminUpdated,
      },
    });
  } catch (error) {
    console.error("Error fetching pricing history:", error);
    res
      .status(500)
      .json({ success: false, message: "Internal Server Error", error });
  }
};

exports.markPaymentReceived = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { receivedAt, paidAmount } = req.body;

    const order = await Order.findById(orderId)
      .populate("userId")
      .populate("items.categoryId");

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    const finalAmount = order.finalAmount || order.totalAmount;
    const paymentAmount = paidAmount || finalAmount;

    const paymentReq = {
      params: { orderId },
      body: {
        paidAmount: paymentAmount,
        paymentMethod: "cash-on-delivery",
        note: `Payment received at ${receivedAt || "delivery"}`,
        isPartial: paidAmount ? paidAmount < finalAmount : false,
      },
    };

    const paymentResponse = await this.processPayment(paymentReq, res);

    if (!res.headersSent) {
      const isPartial = paidAmount && paidAmount < finalAmount;

      await sendUserNotification({
        receiverId: order.userId._id,
        title: isPartial ? "Partial Payment Received" : "Payment Received",
        body: isPartial
          ? `We received ₹${paymentAmount} for your order. Remaining amount is ₹${finalAmount - paymentAmount}.`
          : `Full payment of ₹${paymentAmount} has been received for your order. Thank you!`,
        notificationType: isPartial
          ? "PAYMENT_PARTIAL_RECEIVED"
          : "PAYMENT_RECEIVED",
        orderId: order._id,
      });

      await sendAdminNotification({
        title: isPartial ? "Partial Payment Received" : "Payment Received",
        body: isPartial
          ? `Partial payment of ₹${paymentAmount} received for order. Remaining ₹${finalAmount - paymentAmount}.`
          : `Full payment of ₹${paymentAmount} received for order.`,
        notificationType: isPartial
          ? "PAYMENT_PARTIAL_RECEIVED"
          : "PAYMENT_RECEIVED",
      });
    }

    return paymentResponse;
  } catch (error) {
    console.error("Error marking payment received:", error);
    return res.status(500).json({
      message: "Internal Server Error",
      error: error.message,
    });
  }
};

exports.updateOrderStatus = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { status } = req.body;

    const validStatuses = [
      "pickup-scheduled",
      "picked-up",
      "in-process",
      "out-for-delivery",
      "delivered",
      "cancelled",
    ];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: "Invalid order status" });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    const statusFlow = [
      "pickup-scheduled",
      "picked-up",
      "in-process",
      "out-for-delivery",
      "delivered",
    ];

    const currentIndex = statusFlow.indexOf(order.orderStatus);
    const newIndex = statusFlow.indexOf(status);

    if (newIndex !== -1 && currentIndex !== -1 && newIndex < currentIndex) {
      return res.status(400).json({
        message: `Order cannot move from '${order.orderStatus}' to '${status}'`,
      });
    }

    if (order.orderStatus === "delivered") {
      return res.status(400).json({
        message: "Delivered orders cannot be updated",
      });
    }

    if (order.orderStatus === "cancelled") {
      return res.status(400).json({
        message: "Cancelled orders cannot be updated",
      });
    }

    order.orderStatus = status;
    await order.save();

    const statusNotificationMap = {
      "pickup-scheduled": {
        title: "Pickup Scheduled",
        userBody: "Your pickup for order has been scheduled.",
        adminBody: "Pickup scheduled for order.",
        type: "ORDER_PICKUP_SCHEDULED",
      },
      "picked-up": {
        title: "Order Picked Up",
        userBody: "Your order has been picked up successfully.",
        adminBody: "Order has been picked up.",
        type: "ORDER_PICKED_UP",
      },
      "in-process": {
        title: "Order In Process",
        userBody: "Your order is currently being processed.",
        adminBody: "Order has been moved to processing.",
        type: "ORDER_IN_PROCESS",
      },
      "out-for-delivery": {
        title: "Out for Delivery",
        userBody: "Your order is out for delivery.",
        adminBody: "Order is out for delivery.",
        type: "ORDER_OUT_FOR_DELIVERY",
      },
      delivered: {
        title: "Order Delivered",
        userBody: "Your order has been delivered successfully.",
        adminBody: "Order delivered successfully.",
        type: "ORDER_DELIVERED",
      },
      cancelled: {
        title: "Order Cancelled",
        userBody: "Your order has been cancelled.",
        adminBody: "Order has been cancelled.",
        type: "ORDER_CANCELLED",
      },
    };

    const notify = statusNotificationMap[status];

    if (notify) {
      await sendUserNotification({
        receiverId: order.userId,
        title: notify.title,
        body: notify.userBody,
        notificationType: notify.type,
        orderId: order._id,
      });

      await sendAdminNotification({
        title: notify.title,
        body: notify.adminBody,
        notificationType: notify.type,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Order status updated successfully",
      order,
    });
  } catch (error) {
    console.error("Error updating order status:", error);
    return res.status(500).json({
      message: "Internal Server Error",
      error: error.message,
    });
  }
};

exports.getOrderById = async (req, res) => {
  try {
    const { orderId } = req.params;

    const order = await Order.findById(orderId)
      .populate({
        path: "userId",
        select:
          "-password -refreshToken -emailOtp -phoneOtp -tokenExpiry -isVerified -isPhoneVerified -isEmailVerified -phoneOtpExpiresAt -emailOtpExpiresAt",
      })
      .populate("pickupEmployee")
      .populate("deliveryEmployee")
      .populate("items.categoryId")
      .populate({
        path: "priceHistory.updatedBy",
        select: "fullName email",
      })
      .populate("pickupAddress")
      .populate("deliveryAddress");

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    res.status(200).json({
      message: "Order retrieved successfully",
      order,
    });
  } catch (error) {
    console.error("Error retrieving order:", error);
    res.status(500).json({
      message: "Internal Server Error",
      error: error.message,
    });
  }
};

exports.getAllOrders = async (req, res) => {
  try {
    const { page = 1, limit = 10, search = "", categoryId, status } = req.query;

    const skip = (page - 1) * limit;

    const query = {};

    if (categoryId) {
      query["items.subCategoryId"] = categoryId;
    }

    if (status) {
      query.orderStatus = status;
    }

    const orders = await Order.find(query)
      .populate({
        path: "userId",
        select: "fullName email phoneNumber",
      })
      .populate("pickupEmployee")
      .populate("deliveryEmployee")
      .populate("items.subCategoryId")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const totalOrders = await Order.countDocuments(query);

    let filteredOrders = orders;
    if (search) {
      const lowerSearch = search.toLowerCase();
      filteredOrders = orders.filter(
        (order) =>
          order.userId?.fullName?.toLowerCase().includes(lowerSearch) ||
          order.userId?.email?.toLowerCase().includes(lowerSearch),
      );
    }

    res.status(200).json({
      success: true,
      message: "Orders retrieved successfully",
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(totalOrders / limit),
        totalOrders: totalOrders,
      },
      orders: filteredOrders,
    });
  } catch (error) {
    console.error("Error retrieving orders:", error);
    res
      .status(500)
      .json({ success: false, message: "Internal Server Error", error });
  }
};

exports.getOrdersByUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const orders = await Order.find({ userId })
      .populate("items.subCategoryId")
      .populate("pickupEmployee")
      .populate("deliveryEmployee")
      .populate("pickupAddress")
      .populate("deliveryAddress")
      .sort({ createdAt: -1 });

    if (!orders || orders.length === 0) {
      return res.status(404).json({ message: "No orders found for this user" });
    }

    const ordersWithPayments = await Promise.all(
      orders.map(async (order) => {
        const payment = await Payment.findOne({ orderId: order._id });
        return {
          ...order.toObject(),
          payment,
        };
      }),
    );

    res.status(200).json({
      message: "Orders retrieved successfully",
      orders: ordersWithPayments,
    });
  } catch (error) {
    console.error("Error retrieving orders by user:", error);
    res.status(500).json({ message: "Internal Server Error", error });
  }
};

exports.getOrdersByEmployee = async (req, res) => {
  try {
    const { employeeId } = req.params;

    const orders = await Order.find({
      $or: [{ pickupEmployee: employeeId }, { deliveryEmployee: employeeId }],
    })
      .populate("userId")
      .populate("items.categoryId")
      .populate("pickupAddress")
      .populate("deliveryAddress")
      .sort({ createdAt: -1 });

    if (!orders || orders.length === 0) {
      return res
        .status(404)
        .json({ message: "No active orders found for this employee" });
    }

    res.status(200).json({
      message: "Orders retrieved successfully",
      orders,
    });
  } catch (error) {
    console.error("Error retrieving orders by employee:", error);
    res.status(500).json({
      message: "Internal Server Error",
      error: error.message,
    });
  }
};

exports.getAllPayments = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      paymentMethod,
      paymentStatus,
      startDate,
      endDate,
      sort = "desc",
    } = req.query;

    const skip = (page - 1) * limit;

    const query = {};

    if (paymentMethod) {
      query.paymentMethod = paymentMethod;
    }

    if (paymentStatus) {
      query.paymentStatus = paymentStatus;
    }

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query.createdAt.$lte = end;
      }
    }

    const payments = await Payment.find(query)
      .populate({
        path: "userId",
        select: "fullName email phoneNumber",
      })
      .populate({
        path: "orderId",
        select: "totalAmount finalAmount orderStatus items",
        populate: {
          path: "items.subCategoryId",
          select: "name",
        },
      })
      .sort({ createdAt: sort === "asc" ? 1 : -1 })
      .skip(parseInt(skip))
      .limit(parseInt(limit));

    const totalPayments = await Payment.countDocuments(query);

    res.status(200).json({
      success: true,
      message: "Payments retrieved successfully",
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(totalPayments / limit),
        totalPayments,
      },
      filtersUsed: {
        paymentMethod: paymentMethod || "all",
        paymentStatus: paymentStatus || "all",
        dateRange: {
          start: startDate || "none",
          end: endDate || "none",
        },
      },
      payments,
    });
  } catch (error) {
    console.error("Error fetching payments:", error);
    res.status(500).json({
      success: false,
      message: "Internal Server Error",
      error,
    });
  }
};

exports.getOrderStats = async (req, res) => {
  try {
    const { date } = req.query;
    const now = new Date();

    let selectedDate = date ? new Date(date) : now;

    if (isNaN(selectedDate)) {
      return res.status(400).json({
        success: false,
        message: "Invalid date format. Use YYYY-MM-DD.",
      });
    }

    const startOfDay = new Date(selectedDate.setHours(0, 0, 0, 0));
    const endOfDay = new Date(selectedDate.setHours(23, 59, 59, 999));

    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay());
    startOfWeek.setHours(0, 0, 0, 0);

    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const dailyCount = await Order.countDocuments({
      createdAt: { $gte: startOfDay, $lte: endOfDay },
    });

    const weeklyCount = await Order.countDocuments({
      createdAt: { $gte: startOfWeek },
    });

    const monthlyCount = await Order.countDocuments({
      createdAt: { $gte: startOfMonth },
    });

    const totalOrders = await Order.countDocuments();

    const dailyRevenue = await Payment.aggregate([
      {
        $match: {
          createdAt: { $gte: startOfDay, $lte: endOfDay },
          paymentStatus: { $in: ["completed", "partial"] },
        },
      },
      {
        $group: {
          _id: null,
          totalPaid: { $sum: "$paidAmount" },
          totalDue: { $sum: "$dueAmount" },
        },
      },
    ]);

    const pickupCount = await Task.countDocuments({
      taskType: "pickup",
      scheduledDate: { $gte: startOfDay, $lte: endOfDay },
    });

    const deliveryCount = await Task.countDocuments({
      taskType: "delivery",
      scheduledDate: { $gte: startOfDay, $lte: endOfDay },
    });

    res.status(200).json({
      success: true,
      message: date
        ? `Order & task stats for ${date}`
        : "Order statistics fetched successfully",
      summary: {
        totalOrders,
        dailyCount,
        weeklyCount,
        monthlyCount,
        dailyRevenue: dailyRevenue[0]?.totalPaid || 0,
        dailyDue: dailyRevenue[0]?.totalDue || 0,
        date: date || now.toISOString().split("T")[0],
        totalPickups: pickupCount,
        totalDeliveries: deliveryCount,
      },
    });
  } catch (error) {
    console.error("Error fetching order stats:", error);
    res.status(500).json({
      success: false,
      message: "Internal Server Error",
      error,
    });
  }
};

exports.getPaymentSummaryByDate = async (req, res) => {
  try {
    const { date } = req.query;

    if (!date) {
      return res.status(400).json({
        success: false,
        message: "Please provide a date in YYYY-MM-DD format.",
      });
    }

    const selectedDate = new Date(date);
    if (isNaN(selectedDate)) {
      return res.status(400).json({
        success: false,
        message: "Invalid date format. Use YYYY-MM-DD.",
      });
    }

    const startOfDay = new Date(selectedDate.setHours(0, 0, 0, 0));
    const endOfDay = new Date(selectedDate.setHours(23, 59, 59, 999));

    const payments = await Payment.find({
      $or: [
        { createdAt: { $gte: startOfDay, $lte: endOfDay } },
        { "payments.paidAt": { $gte: startOfDay, $lte: endOfDay } },
      ],
    })
      .populate({
        path: "orderId",
        select: "orderStatus pickupEmployee deliveryEmployee finalAmount",
        populate: [
          { path: "pickupEmployee", select: "fullName" },
          { path: "deliveryEmployee", select: "fullName" },
        ],
      })
      .populate({
        path: "userId",
        select: "fullName email phoneNumber",
      })
      .sort({ createdAt: -1 });

    if (!payments.length) {
      return res.status(200).json({
        success: true,
        message: `No payments found for ${date}`,
        date,
        totalPayments: 0,
        totalCollected: 0,
        payments: [],
      });
    }

    const formattedPayments = payments.map((p) => ({
      paymentId: p._id,
      amount: p.amount,
      paidAmount: p.paidAmount,
      dueAmount: p.dueAmount,
      paymentMethod: p.paymentMethod,
      paymentStatus: p.paymentStatus,
      orderStatus: p.orderId?.orderStatus || "N/A",
      customerName: p.userId?.fullName || "N/A",
      customerEmail: p.userId?.email || "N/A",
      customerPhone: p.userId?.phoneNumber || "N/A",
      pickupEmployee: p.orderId?.pickupEmployee?.fullName || "Not Assigned",
      deliveryEmployee: p.orderId?.deliveryEmployee?.fullName || "Not Assigned",
      transactions: p.payments.filter(
        (payment) =>
          new Date(payment.paidAt) >= startOfDay &&
          new Date(payment.paidAt) <= endOfDay,
      ),
    }));

    const totalCollected = formattedPayments.reduce((sum, p) => {
      const dailyTransactions = p.transactions.reduce(
        (txnSum, txn) => txnSum + txn.paid,
        0,
      );
      return sum + dailyTransactions;
    }, 0);

    res.status(200).json({
      success: true,
      message: `Payment summary for ${date}`,
      date,
      totalPayments: payments.length,
      totalCollected,
      payments: formattedPayments,
    });
  } catch (error) {
    console.error("Error fetching payment summary by date:", error);
    res.status(500).json({
      success: false,
      message: "Internal Server Error",
      error,
    });
  }
};

exports.getAllEmployeesTaskSummaryByDate = async (req, res) => {
  try {
    const { date } = req.query;

    if (!date) {
      return res.status(400).json({
        success: false,
        message: "Please provide a date in YYYY-MM-DD format.",
      });
    }

    const selectedDate = new Date(date);
    if (isNaN(selectedDate)) {
      return res.status(400).json({
        success: false,
        message: "Invalid date format. Use YYYY-MM-DD.",
      });
    }

    const startOfDay = new Date(selectedDate.setHours(0, 0, 0, 0));
    const endOfDay = new Date(selectedDate.setHours(23, 59, 59, 999));

    const employees = await Employee.find({ employeeStatus: "active" }).select(
      "fullName email phoneNumber position",
    );

    if (!employees.length) {
      return res.status(404).json({
        success: false,
        message: "No active employees found",
      });
    }

    const tasks = await Task.find({
      scheduledDate: { $gte: startOfDay, $lte: endOfDay },
    })
      .populate({
        path: "orderId",
        select: "orderStatus totalAmount finalAmount paymentStatus userId",
        populate: {
          path: "userId",
          select: "fullName email phoneNumber",
        },
      })
      .populate({
        path: "pickupAddress",
        select: "street city state postalCode",
      })
      .populate({
        path: "deliveryAddress",
        select: "street city state postalCode",
      })
      .populate({
        path: "employeeId",
        select: "fullName email phoneNumber position",
      })
      .sort({ scheduledDate: 1 });

    const summary = employees.map((employee) => {
      const employeeTasks = tasks.filter(
        (t) => t.employeeId?._id.toString() === employee._id.toString(),
      );

      const formattedTasks = employeeTasks.map((t) => ({
        taskId: t._id,
        taskType: t.taskType,
        status: t.status,
        timeSlot: t.timeSlot,
        orderStatus: t.orderId?.orderStatus || "N/A",
        orderAmount: t.orderId?.finalAmount || t.orderId?.totalAmount || 0,
        paymentStatus: t.orderId?.paymentStatus || "N/A",
        customerName: t.orderId?.userId?.fullName || "N/A",
        pickupAddress: t.pickupAddress
          ? `${t.pickupAddress.street}, ${t.pickupAddress.city}, ${t.pickupAddress.state}, ${t.pickupAddress.postalCode}`
          : "N/A",
        deliveryAddress: t.deliveryAddress
          ? `${t.deliveryAddress.street}, ${t.deliveryAddress.city}, ${t.deliveryAddress.state}, ${t.deliveryAddress.postalCode}`
          : "N/A",
        notes: t.notes || "",
      }));

      return {
        employeeId: employee._id,
        fullName: employee.fullName,
        email: employee.email,
        phoneNumber: employee.phoneNumber,
        position: employee.position,
        totalTasks: formattedTasks.length,
        pending: formattedTasks.filter((t) => t.status === "pending").length,
        inProgress: formattedTasks.filter((t) => t.status === "in-progress")
          .length,
        completed: formattedTasks.filter((t) => t.status === "completed")
          .length,
        cancelled: formattedTasks.filter((t) => t.status === "cancelled")
          .length,
        tasks: formattedTasks,
      };
    });

    res.status(200).json({
      success: true,
      message: `Employee task summary for ${date}`,
      date,
      totalEmployees: employees.length,
      summary,
    });
  } catch (error) {
    console.error("Error fetching all employees task summary:", error);
    res.status(500).json({
      success: false,
      message: "Internal Server Error",
      error,
    });
  }
};
