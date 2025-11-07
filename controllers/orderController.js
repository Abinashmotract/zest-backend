const Order = require('../models/orderModel');
const Cart = require('../models/cartModel');
const Payment = require('../models/paymentModel');
const Task = require('../models/taskModel');
const generateInvoicePDF = require("../utils/generateInvoicePDF");
const sendInvoiceEmail = require("../utils/sendInvoiceEmail");
const path = require("path");


exports.bookPickup = async (req, res) => {
  try {
    const { userId, pickupAddressId, deliveryAddressId, scheduledPickupDate, scheduledPickupTimeSlot } = req.body;

    const cart = await Cart.findOne({ userId }).populate('selectedCategories.categoryId');
    if (!cart || cart.selectedCategories.length === 0) {
      return res.status(400).json({ message: 'Cart is empty' });
    }

    const items = cart.selectedCategories.map(item => ({
      categoryId: item.categoryId._id,
      quantity: item.quantity,
      pricePerPiece: item.categoryId.pricePerPiece,
      totalPrice: item.categoryId.pricePerPiece * item.quantity,
    }));

    const totalAmount = items.reduce((sum, item) => sum + item.totalPrice, 0);

    const order = await Order.create({
      userId,
      items,
      totalAmount,
      pickupAddress: pickupAddressId,
      deliveryAddress: deliveryAddressId,
      scheduledPickupDate,
      scheduledPickupTimeSlot,
      paymentMethod: 'cash-on-delivery',
      paymentStatus: 'pending',
      orderStatus: 'pickup-scheduled',
    });

    await Payment.create({
      userId,
      orderId: order._id,
      amount: totalAmount,
      paymentMethod: 'cash-on-delivery',
      paymentStatus: 'pending',
      invoiceNumber: `TEMP-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
    });

    await Cart.findOneAndUpdate({ userId }, { selectedCategories: [] });

    return res.status(201).json({
      message: 'Pickup booked successfully',
      order,
    });
  } catch (error) {
    console.error('Error booking pickup:', error);
    res.status(500).json({ message: 'Internal Server Error', error });
  }
};

exports.assignEmployeePickup = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { employeeId } = req.body;

    const order = await Order.findById(orderId);
    if (!order) return res.status(404).json({ message: "Order not found" });

    if (order.pickupEmployee) {
      return res.status(400).json({ message: "Pickup employee already assigned" });
    }

    // Create pickup task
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

    res.status(200).json({
      success: true,
      message: "Pickup employee assigned successfully",
      order,
      task: pickupTask,
    });
  } catch (error) {
    console.error("Error assigning pickup employee:", error);
    res.status(500).json({ success: false, message: "Internal Server Error", error });
  }
};

exports.assignDeliveryEmployee = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { employeeId, scheduledDate, timeSlot } = req.body;

    const order = await Order.findById(orderId);
    if (!order) return res.status(404).json({ message: "Order not found" });

    if (order.deliveryEmployee) {
      return res.status(400).json({ message: "Delivery employee already assigned" });
    }

    const deliveryTask = await Task.create({
      orderId: order._id,
      employeeId,
      pickupAddress: order.pickupAddress,
      deliveryAddress: order.deliveryAddress,
      taskType: "delivery",
      scheduledDate,
      timeSlot,
    });

    order.deliveryEmployee = employeeId;
    order.deliveryTaskId = deliveryTask._id;
    await order.save();

    res.status(200).json({
      success: true,
      message: "Delivery employee assigned successfully",
      order,
      task: deliveryTask,
    });
  } catch (error) {
    console.error("Error assigning delivery employee:", error);
    res.status(500).json({ success: false, message: "Internal Server Error", error });
  }
};



exports.markPaymentReceived = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { receivedAt } = req.body;
    const order = await Order.findById(orderId)
      .populate("userId")
      .populate("items.categoryId");

    if (!order) return res.status(404).json({ message: "Order not found" });
    if (order.paymentStatus === "paid") {
      return res.status(400).json({ message: "Payment already marked as paid" });
    }

    order.paymentStatus = "paid";
    order.isPaidAt = receivedAt;
    await order.save();

    const invoiceNumber = `INV-${Date.now()}`;
    const transactionId = `TXN-${Math.floor(Math.random() * 1000000000)}`;

    const payment = await Payment.findOneAndUpdate(
      { orderId },
      {
        paymentStatus: "completed",
        invoiceNumber,
        transactionId,
      },
      { new: true }
    );

    const filePath = await generateInvoicePDF(order, order.userId, payment);

    const baseUrl = process.env.BASE_URL || `${req.protocol}://${req.get("host")}`;
    const invoiceUrl = `${baseUrl}/invoices/${path.basename(filePath)}`;

    payment.invoiceUrl = invoiceUrl;
    await payment.save();

    order.invoiceUrl = invoiceUrl;
    await order.save();

    try {
      await sendInvoiceEmail(order.userId.email, invoiceUrl);
      console.log("Invoice email sent to:", order.userId.email);
    } catch (emailError) {
      console.error("Failed to send invoice email:", emailError);
    }

    res.status(200).json({
      message: `Payment received successfully at ${receivedAt}`,
      order,
      payment,
    });
  } catch (error) {
    console.error("Error marking payment received:", error);
    res.status(500).json({ message: "Internal Server Error", error });
  }
};

exports.updateOrderStatus = async (req, res) => {
  try {
    const { orderId} = req.params;
    const { status } = req.body;

    const validStatuses = ['pickup-scheduled', 'picked-up', 'in-process', 'out-for-delivery', 'delivered', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid order status' });
    }

    const order = await Order.findByIdAndUpdate(
      orderId,
      { orderStatus: status },
      { new: true }
    );

    if (!order) return res.status(404).json({ message: 'Order not found' });

    res.status(200).json({ message: 'Order status updated', order });
  } catch (error) {
    console.error('Error updating order status:', error);
    res.status(500).json({ message: 'Internal Server Error', error });
  }
};

exports.getOrderById = async (req, res) => {
  try {
    const { orderId } = req.params;
    const order = await Order.findById(orderId)
      .populate("userId")
      .populate("assignedEmployee")
      .populate("items.categoryId");

    if (!order) return res.status(404).json({ message: 'Order not found' });

    res.status(200).json({ message: 'Order retrieved successfully', order });
  } catch (error) {
    console.error('Error retrieving order:', error);
    res.status(500).json({ message: 'Internal Server Error', error });
  }
};


exports.getAllOrders = async (req, res) => {
  try {
    const { page = 1, limit = 10, search = "", categoryId } = req.query;

    const skip = (page - 1) * limit;

    const query = {};

    if (categoryId) {
      query["items.categoryId"] = categoryId;
    }
    const orders = await Order.find(query)
      .populate({
        path: "userId",
        select: "fullName email phoneNumber",
      })
      .populate("pickupEmployee")
      .populate("deliveryEmployee")
      .populate("items.categoryId")
      .sort({ createdAt: -1 });

    let filteredOrders = orders;
    if (search) {
      const lowerSearch = search.toLowerCase();
      filteredOrders = orders.filter(order =>
        (order.userId?.fullName?.toLowerCase().includes(lowerSearch)) ||
        (order.userId?.email?.toLowerCase().includes(lowerSearch))
      );
    }

    const paginatedOrders = filteredOrders.slice(skip, skip + parseInt(limit));

    res.status(200).json({
      success: true,
      message: "Orders retrieved successfully",
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(filteredOrders.length / limit),
        totalOrders: filteredOrders.length,
      },
      orders: paginatedOrders,
    });

  } catch (error) {
    console.error("Error retrieving orders:", error);
    res.status(500).json({ success: false, message: "Internal Server Error", error });
  }
};


exports.getOrdersByUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const orders = await Order.find({ userId })
      .populate("items.categoryId")
      .populate("assignedEmployee");

    if (!orders || orders.length === 0) {
      return res.status(404).json({ message: 'No orders found for this user' });
    }

    res.status(200).json({ message: 'Orders retrieved successfully', orders });
  } catch (error) {
    console.error('Error retrieving orders by user:', error);
    res.status(500).json({ message: 'Internal Server Error', error });
  }
};

exports.getOrdersByEmployee = async (req, res) => {
  try {
    const { employeeId } = req.params;
    const orders = await Order.find({ assignedEmployee: employeeId })
      .populate("userId")
      .populate("items.categoryId");

    if (!orders || orders.length === 0) {
      return res.status(404).json({ message: 'No orders found for this employee' });
    }

    res.status(200).json({ message: 'Orders retrieved successfully', orders });
  } catch (error) {
    console.error('Error retrieving orders by employee:', error);
    res.status(500).json({ message: 'Internal Server Error', error });
  }
};
