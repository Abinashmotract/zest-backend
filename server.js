const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const path = require('path');

const connectDB = require('./config/db'); 
require("./config/firebaseConfig");


const authRoutes = require('./routes/authRoutes');
const adminAuthRoutes = require('./routes/authAdminRoutes');
const employeeRoutes = require('./routes/employeeRoutes');
const serviceCategoryRoutes = require('./routes/serviceCategoryRoutes');
const cartRoutes = require('./routes/cartRoutes');
const userRoutes = require('./routes/userRoutes');
const addressRoutes = require('./routes/addressRoutes');
const orderRoutes = require('./routes/orderRoutes');
const taskRoutes = require('./routes/taskRoutes');
const feedbackRoutes = require('./routes/feedbackRoutes');
const staticContentRoutes = require('./routes/staticContentRoutes');
const offlineOderRoutes = require('./routes/offlineOrderRoutes');
const couponRoutes = require("./routes/couponRoutes");
const deviceToken = require("./routes/deviceTokenRoutes");
const notification = require("./routes/notificationRoutes");
const faqRoutes = require("./routes/faqRoutes")

const app = express();

app.use(cors());
app.use(express.json());
app.use(cookieParser());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use('/api/employee', employeeRoutes);
app.use('/api/auth/admin', adminAuthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/service-category', serviceCategoryRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/user', userRoutes);
app.use('/api/order', orderRoutes);
app.use('/api/address', addressRoutes);
app.use('/api/task', taskRoutes);
app.use('/api/feedback', feedbackRoutes);
app.use('/api/staticContent', staticContentRoutes);
app.use('/api/adminorder', offlineOderRoutes);
app.use('/api/coupon',couponRoutes);
app.use("/api/deviceToken",deviceToken);
app.use("/api/notification", notification);
app.use("/api/faq", faqRoutes)

app.get('/', (req, res) => {
  res.send('Zest dry cleaners Backend!');
});

const startServer = async () => {
  const secrets = await connectDB(); 

  const PORT =
    secrets?.PORT ;

  app.listen(PORT, () =>
    console.log(`Server running on port ${PORT}`)
  );
};

startServer();
