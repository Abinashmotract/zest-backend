const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const Order = require("../models/orderModel");
const Payment = require("../models/paymentModel");
const User = require("../models/userModel");
const Address = require("../models/addressModel");
const ServiceCategory = require("../models/serviceCategoryModel"); 
const sendEmail = require("../utils/sendEmail");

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

    if ((!userId && (!fullName || !email || !phoneNumber)) || !items?.length) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    let user;

    if (userId) {
      user = await User.findById(userId);
      if (!user) throw new Error("Invalid userId provided");
    } else {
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
        { session }
      );

      user = newUser[0];

      if (email) {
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

        await sendEmail(email, "Your Account Created - Order Confirmation", userEmailContent);
      } else {
        console.warn("⚠️ Skipping credentials email — no email address provided.");
      }
    }

    let addressDoc;

    if (addressId) {
      addressDoc = await Address.findById(addressId);
      if (!addressDoc) throw new Error("Invalid addressId provided");
    } else {
      if (!deliveryAddress) {
        throw new Error("Delivery address is required when addressId is not provided");
      }

      const existingAddress = await Address.findOne({
        userId: user._id,
        zipCode: deliveryAddress.zipCode,
        houseNumber: deliveryAddress.houseNumber,
      });

      addressDoc =
        existingAddress ||
        (
          await Address.create(
            [
              {
                userId: user._id,
                ...deliveryAddress,
              },
            ],
            { session }
          )
        )[0];
    }

    const categoryIds = items.map((i) => i.categoryId);
    const categories = await ServiceCategory.find({ _id: { $in: categoryIds } });

    if (categories.length !== items.length)
      throw new Error("One or more categoryIds are invalid");

    const finalItems = items.map((item) => {
      const category = categories.find((c) => c._id.toString() === item.categoryId);
      const totalPrice = category.pricePerPiece * item.quantity;
      return {
        categoryId: category._id,
        quantity: item.quantity,
        pricePerPiece: category.pricePerPiece,
        totalPrice,
      };
    });

    const totalAmount = finalItems.reduce((sum, i) => sum + i.totalPrice, 0);

    const order = await Order.create(
      [
        {
          userId: user._id,
          items: finalItems,
          totalAmount,
          deliveryAddress: addressDoc._id,
          orderStatus: "in-process",
          paymentMethod: "cash-on-delivery",
          paymentStatus: "pending",
        },
      ],
      { session }
    );

    const payment = await Payment.create(
      [
        {
          userId: user._id,
          orderId: order[0]._id,
          amount: totalAmount,
          paymentMethod: "cash-on-delivery",
          paymentStatus: "pending",
          invoiceNumber: `TEMP-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
        },
      ],
      { session }
    );

    await session.commitTransaction();
    await session.endSession();

    if (user.email) {
      const orderEmailContent = `
        <h3>Order Confirmation</h3>
        <p>Hello ${user.fullName},</p>
        <p>Your offline order has been successfully created!</p>
        <p><b>Order ID:</b> ${order[0]._id}</p>
        <p><b>Total Amount:</b> $${totalAmount}</p>
        <p><b>Status:</b> In Process</p>
        <p><b>Delivery Address:</b> ${addressDoc.houseNumber || ""}, ${addressDoc.streetName || ""}, ${addressDoc.area || ""}, ${addressDoc.city}, ${addressDoc.state}</p>
        <p>You can log in to our app to track your order anytime.</p>
      `;

      await sendEmail(user.email, "Order Created Successfully", orderEmailContent);
    } else {
      console.warn("Skipping order email — user has no valid email.");
    }

    return res.status(201).json({
      success: true,
      message: "Offline order created successfully",
      user,
      address: addressDoc,
      order: order[0],
      payment: payment[0],
    });
  } catch (error) {
    console.error("Error creating offline order:", error);
    await safeAbortAndEnd(session);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
      error: error.message,
    });
  }
};
