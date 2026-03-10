const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const path = require("path");
const http = require("http");
const { Server } = require("socket.io");

const connectDB = require("./config/db");
const { loadSecrets, getSecret } = require("./config/secrets");

require("./config/firebaseConfig");

const startServer = async () => {
  try {
    await loadSecrets();
    await connectDB();
    require("dotenv").config(); 

    const app = express();

    app.use(cors());
    app.use(express.json());
    app.use(cookieParser());
    app.use("/uploads", express.static(path.join(__dirname, "uploads")));

    // ✅ ROUTES
    app.use("/api/employee", require("./routes/employeeRoutes"));
    app.use("/api/auth/admin", require("./routes/authAdminRoutes"));
    app.use("/api/auth", require("./routes/authRoutes"));
    app.use("/api/service-category", require("./routes/serviceCategoryRoutes"));
    app.use("/api/cart", require("./routes/cartRoutes"));
    app.use("/api/user", require("./routes/userRoutes"));
    app.use("/api/order", require("./routes/orderRoutes"));
    app.use("/api/address", require("./routes/addressRoutes"));
    app.use("/api/task", require("./routes/taskRoutes"));
    app.use("/api/feedback", require("./routes/feedbackRoutes"));
    app.use("/api/staticContent", require("./routes/staticContentRoutes"));
    app.use("/api/adminorder", require("./routes/offlineOrderRoutes"));
    app.use("/api/coupon", require("./routes/couponRoutes"));
    app.use("/api/deviceToken", require("./routes/deviceTokenRoutes"));
    app.use("/api/notification", require("./routes/notificationRoutes"));
    app.use("/api/faq", require("./routes/faqRoutes"));
    app.use("/api/support", require("./routes/supportRoutes"));
    app.use("/api/subCategory", require("./routes/subCategoryRoutes"));
    app.use("/api/payment", require("./routes/paymentRoutes"))
    app.use("/api/stripe", require("./routes/sWebhookRoutes"))

    app.get("/", (req, res) => {
      res.send("Zest dry cleaners Backend!");
    });

    console.log("Clover Merchant ID:", process.env.CLOVER_MERCHANT_ID);
console.log("Clover Token Exists:", !!process.env.CLOVER_API_TOKEN);


    const PORT = getSecret("PORT") || 5000;

    const server = http.createServer(app);

    const io = new Server(server, {
      cors: {
        origin: "*", 
      },
    });

    io.on("connection", (socket) => {
      console.log("Socket connected:", socket.id);

      socket.on("disconnect", () => {
        console.log("Socket disconnected:", socket.id);
      });
    });
    app.set("io", io);

    server.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
    });

  } catch (error) {
    console.error("❌ Server startup failed", error);
    process.exit(1);
  }
};

startServer();
