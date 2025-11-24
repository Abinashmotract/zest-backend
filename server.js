const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const dotenv = require('dotenv');


dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());
app.use(cookieParser());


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
const offlineOderRoutes = require('./routes/offlineOrderRoutes')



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
app.use('/api/adminorder',offlineOderRoutes)

const path = require('path');
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
mongoose
  .connect(process.env.MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  })
  .then(() => console.log('MongoDB Connected'))
  .catch((err) => console.error('MongoDB Connection Error:', err));

app.get('/', (req, res) => {
  res.send('Zest dry cleaners Backend!');
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
