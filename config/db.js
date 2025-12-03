const mongoose = require('mongoose');
const { getSecrets } = require('../utils/awsSecrets');

const connectDB = async () => {
  try {
    const secrets = await getSecrets(); 

    const mongoURI =
      secrets?.MONGO_URI ||7979;

    await mongoose.connect(mongoURI);

    console.log("MongoDB connected...");

    return secrets;  

  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
    process.exit(1);
  }
};

module.exports = connectDB;
