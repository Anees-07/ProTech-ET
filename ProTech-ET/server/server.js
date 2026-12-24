

const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config();

const connectDB = require('./config/db');

const app = express();

app.use(cors({
  origin: [
    'https://pro-tech-et-api.vercel.app/api',
    process.env.CLIENT_URL
  ].filter(Boolean),
  credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/uploads', express.static(
  path.join(__dirname, 'uploads')
));

// Connect database before API requests
app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (error) {
    console.error('MongoDB Error:', error.message);
    res.status(500).json({
      message: 'Database connection failed'
    });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    message: 'ProTech ET API is running',
    database: 'connected'
  });
});

// Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/transactions', require('./routes/transactionRoutes'));
app.use('/api/budgets', require('./routes/budgetRoutes'));
app.use('/api/users', require('./routes/userRoutes'));

const { errorHandler } = require('./middleware/errorMiddleware');
app.use(errorHandler);

// Vercel serverless export
module.exports = app;


