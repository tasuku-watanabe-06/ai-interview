require('dotenv').config({ path: require('path').join(__dirname, '../../.env'), override: true });
const express = require('express');
const cors = require('cors');
const scoringRouter = require('./routes/scoring');
const { router: companyRouter } = require('./routes/company');

const app = express();
const PORT = process.env.PORT || 3002;

// Middleware
app.use(cors({ origin: ['http://localhost:5174', 'http://127.0.0.1:5174'] }));
app.use(express.json({ limit: '10mb' }));

// Routes
app.use('/api', scoringRouter);
app.use('/api/company', companyRouter);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', port: PORT, timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`✅ AI Interview Backend running on http://localhost:${PORT}`);
  console.log(`   POST /api/score       — Submit interview for scoring`);
  console.log(`   GET  /api/questions   — Get default questions`);
  console.log(`   GET  /api/company     — Get current company profile`);
  console.log(`   POST /api/company/load — Load company from URL`);
  console.log(`   GET  /api/company/questions — Get company-specific questions`);
});
