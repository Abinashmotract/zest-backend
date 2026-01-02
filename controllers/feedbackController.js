const mongoose = require("mongoose");
const Feedback = require("../models/feedbackModel");
const User = require("../models/userModel");
const Order = require("../models/orderModel");
const Employee = require("../models/employeeModel");

exports.submitFeedback = async (req, res) => {
    try {
        const { userId, orderId, pickupPartnerRating, deliveryPartnerRating, orderRating, comments } = req.body;
        const user = await User.findById(userId);
        const order = await Order.findById(orderId);
        if (!user || !order) {
            return res.status(404).json({ message: "User or Order not found" });
        }
        const feedback = new Feedback({
            userId,
            orderId,
            pickupPartnerRating,
            deliveryPartnerRating,
            orderRating,
            comments
        });
        await feedback.save();
        res.status(201).json({ message: "Feedback submitted successfully", feedback });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }   
};

exports.getFeedbackByOrder = async (req, res) => {
    try {
        const { orderId } = req.params;
        const feedback = await Feedback.findOne({ orderId });
        if (!feedback) {
            return res.status(404).json({ message: "Feedback not found for this order" });
        }
        res.status(200).json({ feedback });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

exports.deleteFeedback = async (req, res) => {
    try {
        const { feedbackId } = req.params;
        const feedback = await Feedback.findByIdAndDelete(feedbackId);
        if (!feedback) {
            return res.status(404).json({ message: "Feedback not found" });
        }
        res.status(200).json({ message: "Feedback deleted successfully" });
    } catch (error) {
        res.status(500).json({ message: "Server error", error: error.message });
    }
};

exports.getAllFeedback = async (req, res) => {
  try {
    const { page = 1, limit = 10, sort = "desc", search = "" } = req.query;
    const skip = (page - 1) * limit;

    const query = {};

    if (search) {
      const users = await User.find({
        fullName: { $regex: search, $options: "i" },
      }).select("_id");

      query.$or = [
        { userId: { $in: users.map((u) => u._id) } },
        { comments: { $regex: search, $options: "i" } },
      ];
    }
    const feedbackList = await Feedback.find(query)
      .populate({
        path: "userId",
        select: "fullName email phoneNumber profileImage",
      })
      .populate({
        path: "orderId",
        select: "pickupEmployee deliveryEmployee totalAmount orderStatus",
        populate: [
          { path: "pickupEmployee", select: "fullName email" },
          { path: "deliveryEmployee", select: "fullName email" },
        ],
      })
      .sort({ createdAt: sort === "asc" ? 1 : -1 })
      .skip(parseInt(skip))
      .limit(parseInt(limit));

    const totalFeedback = await Feedback.countDocuments(query);

    res.status(200).json({
      success: true,
      message: "Feedback retrieved successfully",
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(totalFeedback / limit),
        totalFeedback,
      },
      feedback: feedbackList,
    });
  } catch (error) {
    console.error("Error fetching feedback:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

exports.getFeedbackForEmployee = async (req, res) => {
  try {
    const { employeeId } = req.params;

    if (!employeeId) {
      return res.status(400).json({ message: "Employee ID is required" });
    }
    const orders = await Order.find({
      $or: [{ pickupEmployee: employeeId }, { deliveryEmployee: employeeId }],
    }).select("_id pickupEmployee deliveryEmployee");

    if (!orders || orders.length === 0) {
      return res.status(404).json({
        message: "No orders found for this employee",
        feedback: [],
      });
    }

    const orderIds = orders.map((order) => order._id);

    const feedbacks = await Feedback.find({ orderId: { $in: orderIds } })
      .populate({
        path: "userId",
        select: "fullName email phoneNumber",
      })
      .populate({
        path: "orderId",
        select:
          "pickupEmployee deliveryEmployee totalAmount orderStatus scheduledPickupDate scheduledPickupTimeSlot",
        populate: [
          { path: "pickupEmployee", select: "fullName email phoneNumber" },
          { path: "deliveryEmployee", select: "fullName email phoneNumber" },
        ],
      });

    if (!feedbacks || feedbacks.length === 0) {
      return res.status(404).json({
        message: "No feedback found for this employee",
        feedback: [],
      });
    }

    let totalRating = 0;
    let ratingCount = 0;

    feedbacks.forEach((fb) => {
      const order = orders.find(
        (o) => o._id.toString() === fb.orderId._id.toString()
      );
      if (order) {
        if (order.pickupEmployee?.toString() === employeeId && fb.pickupPartnerRating) {
          totalRating += fb.pickupPartnerRating;
          ratingCount++;
        }
        if (order.deliveryEmployee?.toString() === employeeId && fb.deliveryPartnerRating) {
          totalRating += fb.deliveryPartnerRating;
          ratingCount++;
        }
      }
    });

    const avgRating = ratingCount > 0 ? (totalRating / ratingCount).toFixed(2) : "0.00";

    res.status(200).json({
      success: true,
      message: "Feedback for employee retrieved successfully",
      employeeId,
      totalFeedbacks: feedbacks.length,
      totalRatingsCounted: ratingCount,
      averageRating: avgRating,
      feedback: feedbacks,
    });
  } catch (error) {
    console.error("Error fetching feedback for employee:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

exports.getEmployeeAvgRating = async (req, res) => {
  try {
    const { employeeId } = req.params;

    if (!employeeId) {
      return res.status(400).json({ message: "Employee ID is required" });
    }

    const orders = await Order.find({
      $or: [{ pickupEmployee: employeeId }, { deliveryEmployee: employeeId }],
    }).select("_id pickupEmployee deliveryEmployee");

    if (!orders || orders.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No orders found for this employee",
        averageRating: "0.00",
        feedback: [],
      });
    }

    const orderIds = orders.map((order) => order._id);

    const feedbacks = await Feedback.find({ orderId: { $in: orderIds } })
      

    if (!feedbacks || feedbacks.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No feedback found for this employee",
        averageRating: "0.00",
      });
    }
    let totalRating = 0;
    let ratingCount = 0;

    feedbacks.forEach((fb) => {
      const order = orders.find(
        (o) => o._id.toString() === fb.orderId._id.toString()
      );

      if (order) {
        if (order.pickupEmployee?.toString() === employeeId && fb.pickupPartnerRating) {
          totalRating += fb.pickupPartnerRating;
          ratingCount++;
        }

        if (order.deliveryEmployee?.toString() === employeeId && fb.deliveryPartnerRating) {
          totalRating += fb.deliveryPartnerRating;
          ratingCount++;
        }
      }
    });

    const avgRating = ratingCount > 0 ? (totalRating / ratingCount).toFixed(2) : "0.00";

    const employee = await Employee.findById(employeeId).select(
      "fullName email phoneNumber position profileImage"
    );

    res.status(200).json({
      success: true,
      message: "Employee average rating calculated successfully",
      employee: employee || null,
      totalFeedbacks: feedbacks.length,
      totalRatingsCounted: ratingCount,
      averageRating: avgRating,
    });
  } catch (error) {
    console.error("Error fetching employee rating:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

exports.getFeedbackByOrderId = async (req, res) => {
  try {
    const { orderId } = req.params;

    if (!orderId) {
      return res.status(400).json({
        success: false,
        message: "Order ID is required"
      });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found"
      });
    }

    const feedback = await Feedback.findOne({ orderId })
      .populate({
        path: "userId",
        select: "fullName email phoneNumber profileImage"
      })
      .populate({
        path: "orderId",
        select: "orderNumber totalAmount orderStatus scheduledPickupDate scheduledPickupTimeSlot pickupEmployee deliveryEmployee",
        populate: [
          { 
            path: "pickupEmployee", 
            select: "fullName email phoneNumber position profileImage" 
          },
          { 
            path: "deliveryEmployee", 
            select: "fullName email phoneNumber position profileImage" 
          }
        ]
      });

    if (!feedback) {
      return res.status(404).json({
        success: false,
        message: "No feedback found for this order",
        feedback: null
      });
    }

    const ratings = [];
    if (feedback.pickupPartnerRating) ratings.push(feedback.pickupPartnerRating);
    if (feedback.deliveryPartnerRating) ratings.push(feedback.deliveryPartnerRating);
    if (feedback.orderRating) ratings.push(feedback.orderRating);

    const averageRating = ratings.length > 0 
      ? (ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length).toFixed(2)
      : "0.00";

    const response = {
      success: true,
      message: "Feedback retrieved successfully",
      feedback: {
        _id: feedback._id,
        userId: feedback.userId,
        orderId: feedback.orderId,
        ratings: {
          pickupPartner: feedback.pickupPartnerRating,
          deliveryPartner: feedback.deliveryPartnerRating,
          order: feedback.orderRating,
          average: parseFloat(averageRating)
        },
        comments: feedback.comments,
        createdAt: feedback.createdAt,
        updatedAt: feedback.updatedAt
      },
      orderDetails: {
        orderNumber: feedback.orderId.orderNumber,
        totalAmount: feedback.orderId.totalAmount,
        status: feedback.orderId.orderStatus,
        pickupDate: feedback.orderId.scheduledPickupDate,
        pickupTime: feedback.orderId.scheduledPickupTimeSlot,
        employees: {
          pickup: feedback.orderId.pickupEmployee,
          delivery: feedback.orderId.deliveryEmployee
        }
      },
      customerDetails: {
        name: feedback.userId.fullName,
        email: feedback.userId.email,
        phone: feedback.userId.phoneNumber,
        profileImage: feedback.userId.profileImage
      }
    };

    res.status(200).json(response);

  } catch (error) {
    console.error("Error fetching feedback by order ID:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message
    });
  }
};