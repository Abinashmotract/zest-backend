const mongoose = require("mongoose");
const { getSecret } = require("./secrets");

const connectDB = async () => {
  try {
    const MONGO_URI = getSecret("MONGO_URI");
    await mongoose.connect(MONGO_URI);
    console.log("✅ MongoDB connected");
  } catch (error) {
    console.error("❌ MongoDB connection failed", error);
    process.exit(1);
  }
};

module.exports = connectDB;
