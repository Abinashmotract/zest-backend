const Subcategory = require("../models/subCategoryModel");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const Order = require("../models/orderModel");
const Payment = require("../models/paymentModel");
const User = require("../models/userModel");
const Address = require("../models/addressModel");
const ServiceCategory = require("../models/serviceCategoryModel");
const sendEmail = require("../utils/sendEmail");
const { sendUserNotification } = require("../utils/notificationService");
const { sendAdminNotification } = require("../utils/adminNotificationService");

const generateAutoPassword = (fullName, phoneNumber) => {
  const namePart = fullName.slice(0, 3).toLowerCase();
  const phonePart = phoneNumber.slice(-3);
  return `${namePart}@${phonePart}`;
};

const safeAbortAndEnd = async (session) => {
  try {
    if (session && session.inTransaction()) {
      await session.abortTransaction();
    }
  } catch (e) {
    console.warn("Transaction cleanup warning:", e.message);
  } finally {
    if (session) await session.endSession();
  }
};

exports.createOfflineOrder = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const {
      userId,
      fullName,
      email,
      phoneNumber,
      addressId,
      deliveryAddress,
      items,
    } = req.body;

    console.log("Received order data:", req.body);

    if (!items || !Array.isArray(items) || items.length === 0) {
      await safeAbortAndEnd(session);
      return res.status(400).json({
        success: false,
        message: "Items are required and must be a non-empty array",
      });
    }

    if (userId) {
      if (!mongoose.Types.ObjectId.isValid(userId)) {
        await safeAbortAndEnd(session);
        return res.status(400).json({
          success: false,
          message: "Invalid user ID format",
        });
      }
    } else {
      if (!fullName || !email || !phoneNumber) {
        await safeAbortAndEnd(session);
        return res.status(400).json({
          success: false,
          message:
            "For new customers, fullName, email, and phoneNumber are required",
        });
      }
    }

    let user;

    if (userId) {
      user = await User.findById(userId).session(session);
      if (!user) {
        await safeAbortAndEnd(session);
        return res.status(404).json({
          success: false,
          message: "User not found with the provided ID",
        });
      }
    } else {
      const existingUser = await User.findOne({ email }).session(session);
      if (existingUser) {
        await safeAbortAndEnd(session);
        return res.status(409).json({
          success: false,
          message:
            "User with this email already exists. Please select the existing user.",
          existingUserId: existingUser._id,
        });
      }

      const autoPassword = generateAutoPassword(fullName, phoneNumber);
      const hashedPassword = await bcrypt.hash(autoPassword, 10);

      const newUser = await User.create(
        [
          {
            fullName,
            email,
            phoneNumber,
            password: hashedPassword,
            isEmailVerified: true,
            isPhoneVerified: true,
            isVerified: true,
            userStatus: "active",
          },
        ],
        { session },
      );

      user = newUser[0];

      if (email) {
        try {
          const userEmailContent = `
            <h3>Welcome, ${fullName}!</h3>
            <p>Your account has been created successfully while placing your order.</p>
            <p><b>Login credentials:</b></p>
            <ul>
              <li><b>Email:</b> ${email}</li>
              <li><b>Password:</b> ${autoPassword}</li>
            </ul>
            <p>You can now log in to our application and track your orders anytime.</p>
          `;
          await sendEmail(
            email,
            "Your Account Created - Order Confirmation",
            userEmailContent,
          );
        } catch (emailError) {
          console.warn("Failed to send welcome email:", emailError.message);
        }
      }
    }

    let addressDoc;

    if (addressId) {
      if (!mongoose.Types.ObjectId.isValid(addressId)) {
        await safeAbortAndEnd(session);
        return res.status(400).json({
          success: false,
          message: "Invalid address ID format",
        });
      }

      addressDoc = await Address.findOne({
        _id: addressId,
        userId: user._id,
      }).session(session);

      if (!addressDoc) {
        await safeAbortAndEnd(session);
        return res.status(404).json({
          success: false,
          message: "Address not found or doesn't belong to the user",
        });
      }
    } else {
      if (!deliveryAddress) {
        await safeAbortAndEnd(session);
        return res.status(400).json({
          success: false,
          message:
            "Delivery address is required when addressId is not provided",
        });
      }

      const requiredAddressFields = [
        "zipCode",
        "houseNumber",
        "streetName",
        "area",
        "city",
        "state",
      ];
      const missingFields = requiredAddressFields.filter(
        (field) => !deliveryAddress[field],
      );

      if (missingFields.length > 0) {
        await safeAbortAndEnd(session);
        return res.status(400).json({
          success: false,
          message: `Missing required address fields: ${missingFields.join(", ")}`,
        });
      }

      const existingAddress = await Address.findOne({
        userId: user._id,
        zipCode: deliveryAddress.zipCode,
        houseNumber: deliveryAddress.houseNumber,
        streetName: deliveryAddress.streetName,
      }).session(session);

      if (existingAddress) {
        addressDoc = existingAddress;
      } else {
        const newAddress = await Address.create(
          [
            {
              userId: user._id,
              addressType: deliveryAddress.addressType || "Home",
              zipCode: deliveryAddress.zipCode,
              houseNumber: deliveryAddress.houseNumber,
              streetName: deliveryAddress.streetName,
              area: deliveryAddress.area,
              city: deliveryAddress.city,
              state: deliveryAddress.state,
              landmark: deliveryAddress.landmark || "",
              isDefault: false,
            },
          ],
          { session },
        );

        addressDoc = newAddress[0];
      }
    }

    // const categoryIds = items.map(item => {
    //   if (!mongoose.Types.ObjectId.isValid(item.categoryId)) {
    //     throw new Error(`Invalid category ID: ${item.categoryId}`);
    //   }
    //   return new mongoose.Types.ObjectId(item.categoryId);
    // });

    const subCategoryIds = items.map((item) => {
      if (!mongoose.Types.ObjectId.isValid(item.subCategoryId)) {
        throw new Error(`Invalid subCategoryId: ${item.subCategoryId}`);
      }
      return new mongoose.Types.ObjectId(item.subCategoryId);
    });

    const subCategories = await Subcategory.find({
      _id: { $in: subCategoryIds },
    }).session(session);

    // const finalItems = items.map(item => {
    //   const category = categories.find(c => c._id.toString() === item.categoryId);
    //   const totalPrice = category.pricePerPiece * item.quantity;
    //   return {
    //     categoryId: category._id,
    //     categoryName: category.categoryName,
    //     quantity: item.quantity,
    //     pricePerPiece: category.pricePerPiece,
    //     totalPrice,
    //   };
    // });

    const finalItems = items.map((item) => {
      const subCategory = subCategories.find(
        (s) => s._id.toString() === item.subCategoryId,
      );

      if (!subCategory) {
        throw new Error(`Subcategory not found: ${item.subCategoryId}`);
      }

      const service = subCategory.services.find(
        (s) => s._id.toString() === item.serviceId,
      );

      if (!service) {
        throw new Error(`Service not found: ${item.serviceId}`);
      }

      const totalPrice = service.pricePerPiece * item.quantity;

      return {
        subCategoryId: subCategory._id,
        serviceId: service._id,
        serviceName: service.serviceName,
        pricePerPiece: service.pricePerPiece,
        quantity: item.quantity,
        totalPrice,
        estimatedDeliveryTime: service.estimatedDeliveryTime,
      };
    });

    const totalAmount = finalItems.reduce(
      (sum, item) => sum + item.totalPrice,
      0,
    );
    const finalAmount = totalAmount;

    // const order = await Order.create(
    //   [
    //     {
    //       userId: user._id,
    //       items: finalItems,
    //       totalAmount,
    //       deliveryAddress: addressDoc._id,
    //       orderStatus: "in-process",
    //       paymentMethod: "cash-on-delivery",
    //       paymentStatus: "pending",
    //       orderType: "offline",
    //       orderDate: new Date(),
    //     },
    //   ],
    //   { session },
    // );

    const order = await Order.create(
      [
        {
          userId: user._id,
          items: finalItems,
          totalAmount,
          finalAmount,
          deliveryAddress: addressDoc._id,
          orderStatus: "in-process",
          paymentMethod: "cash-on-delivery",
          paymentStatus: "pending",
          orderType: "offline",
          orderDate: new Date(),
        },
      ],
      { session },
    );

    const payment = await Payment.create(
      [
        {
          userId: user._id,
          orderId: order[0]._id,
          amount: totalAmount,
          paymentMethod: "cash-on-delivery",
          paymentStatus: "pending",
          invoiceNumber: `INV-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
        },
      ],
      { session },
    );

    await session.commitTransaction();

    if (user.email) {
      try {
        const orderEmailContent = `
          <h3>Order Confirmation</h3>
          <p>Hello ${user.fullName},</p>
          <p>Your offline order has been successfully created!</p>
          <p><b>Order ID:</b> ${order[0]._id}</p>
          <p><b>Total Amount:</b> $${totalAmount}</p>
          <p><b>Status:</b> In Process</p>
          <p><b>Delivery Address:</b> ${addressDoc.houseNumber}, ${addressDoc.streetName}, ${addressDoc.area}, ${addressDoc.city}, ${addressDoc.state} - ${addressDoc.zipCode}</p>
          <p>You can log in to our app to track your order anytime.</p>
        `;
        await sendEmail(
          user.email,
          "Order Created Successfully",
          orderEmailContent,
        );
      } catch (emailError) {
        console.warn(
          "Failed to send order confirmation email:",
          emailError.message,
        );
      }
    }

    await session.endSession();
    await sendUserNotification({
      receiverId: user._id,
      title: "Order Placed Successfully",
      body: `Your order has been placed offline and is currently in process.`,
      notificationType: "ORDER_CREATED",
    });
    await sendAdminNotification({
      title: "Order Placed Successfully",
      body: `You have created an offline order.`,
      notificationType: "ORDER_CREATED",
    });

    return res.status(201).json({
      success: true,
      message: "Offline order created successfully",
      data: {
        user: {
          _id: user._id,
          fullName: user.fullName,
          email: user.email,
          phoneNumber: user.phoneNumber,
        },
        address: addressDoc,
        order: order[0],
        payment: payment[0],
      },
    });
  } catch (error) {
    console.error("Error creating offline order:", error);
    await safeAbortAndEnd(session);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message:
          "User with this email already exists. Please select the existing user.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
      error: error.message,
    });
  }
};

exports.getAllServices = async (req, res) => {
  try {
    const subcategories = await Subcategory.find()
      .populate("category", "categoryName")
      .select("subCategoryName category services");

    res.status(200).json({
      success: true,
      message: "Services retrieved successfully",
      data: subcategories,
    });
  } catch (error) {
    console.error("Error fetching services:", error);

    res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};


exports.getAllServicesot = async (req, res) => {
  try {
    const subcategories = await Subcategory.find()
      .populate("category", "categoryName")
      .select("subCategoryName category services");

    res.status(200).json({
      success: true,
      message: "Services retrieved successfully",
      data: subcategories,
    });
  } catch (error) {
    console.error("Error fetching services:", error);

    res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};