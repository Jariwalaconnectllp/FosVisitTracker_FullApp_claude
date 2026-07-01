const express = require('express');
const cors = require('cors');
const path = require('path');

const authRoutes = require('./routes/auth.routes');
const visitRoutes = require('./routes/visits.routes');
const targetRoutes = require('./routes/targets.routes');
const dealerRoutes = require('./routes/dealers.routes');
const salesmanRoutes = require('./routes/salesmen.routes');
const reportRoutes = require('./routes/reports.routes');
const notificationRoutes = require('./routes/notifications.routes');

const importRoutes = require('./routes/import.routes');

const app = express();

app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/visits', visitRoutes);
app.use('/api/v1/targets', targetRoutes);
app.use('/api/v1/dealers', dealerRoutes);
app.use('/api/v1/salesmen', salesmanRoutes);
app.use('/api/v1/reports', reportRoutes);
app.use('/api/v1/notifications', notificationRoutes);

app.use('/api/v1/import', importRoutes);
app.get('/api/v1/health', (req, res) => res.json({ status: 'ok', timestamp: new Date() }));

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({ message: err.message || 'Internal server error' });
});

module.exports = app;
