require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const { initDatabase } = require('./database');

const app = express();
const PORT = process.env.PORT || 5000;

// ── Security ────────────────────────────────────────────────────────────────
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, max: 20,
  message: { success: false, message: 'Too many attempts. Try again in 15 minutes.' }
});
const apiLimiter = rateLimit({ windowMs: 60 * 1000, max: 300 });

app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// ── DB Init ─────────────────────────────────────────────────────────────────
initDatabase();

// ── Routes ──────────────────────────────────────────────────────────────────
app.use('/api/auth',        authLimiter, require('./routes/auth'));
app.use('/api/records',     apiLimiter,  require('./routes/records'));
app.use('/api/reports',     apiLimiter,  require('./routes/reports'));
app.use('/api/backup',      apiLimiter,  require('./routes/backup'));
app.use('/api/departments', apiLimiter,  require('./routes/departments'));

// ── Health ───────────────────────────────────────────────────────────────────
app.get('/api/health', (req, res) =>
  res.json({ success: true, message: 'KVK API running', timestamp: new Date().toISOString() })
);

// ── 404 ──────────────────────────────────────────────────────────────────────
app.use((req, res) =>
  res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.path}` })
);

// ── Error ─────────────────────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('[ERROR]', err.message);
  res.status(500).json({ success: false, message: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`\n  ✅  KVK Server → http://localhost:${PORT}`);
  console.log(`  🔑  Admin login: admin / Admin@123`);
  console.log(`  🌿  Environment: ${process.env.NODE_ENV || 'development'}\n`);
});
