require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const cors = require('cors'); // You forgot to require cors!

const authRoutes = require('./routes/auth.js');
const adminRoutes = require('./routes/admin');
const appointmentRoutes = require('./routes/appointment');


const PORT = process.env.PORT || 5000;
const FRONTEND_URL = process.env.FRONTEND_URL || '*';

const app = express();



// Middleware
app.use(helmet());
app.use(express.json({ limit: '512kb' }));

app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url} origin=${req.headers.origin || 'none'}`);
  next();
});

// CORS setup
const isDev = process.env.NODE_ENV !== 'production' || FRONTEND_URL === '*';
if (isDev) {
  app.use(cors({ origin: true, credentials: true }));
} else {
  const allowedOrigins = FRONTEND_URL.split(',').map(s => s.trim()).filter(Boolean);
  app.use(cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        console.warn(`Blocked by CORS: ${origin}`);
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true
  }));
}

// Rate limiting
app.use(rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
}));

// Routes
app.get('/api/health', (req, res) => res.json({ ok: true, ts: Date.now() }));
app.use('/api', authRoutes); // Mounted at /api to support /api/signup, /api/login etc.
app.use('/api/admin', adminRoutes);
app.use('/api/appointments', appointmentRoutes);

// Start server
app.listen(PORT, () => {
  console.log(`HAMS backend running on http://localhost:${PORT}`);
});

module.exports = app;
