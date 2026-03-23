const express = require('express');
const router = express.Router();
const {
  extractCompanyProfile,
  generateCompanyQuestions,
  getCurrentCompany,
  setCurrentCompany,
} = require('../services/companyProfile');

let currentQuestions = null; // null = use default questionBank

// GET /api/company — return current company profile
router.get('/', (req, res) => {
  res.json(getCurrentCompany());
});

// POST /api/company/load — load company from URL
router.post('/load', async (req, res) => {
  const { url } = req.body;
  if (!url) return res.status(400).json({ error: 'URLが必要です' });

  console.log(`Loading company from: ${url}`);
  const profile = await extractCompanyProfile(url);
  if (!profile) return res.status(500).json({ error: 'ページの読み込みに失敗しました' });

  profile.url = url;
  setCurrentCompany(profile);

  // Generate company-specific questions
  console.log('Generating company-specific questions...');
  const questions = await generateCompanyQuestions(profile);
  if (questions) {
    currentQuestions = questions;
    console.log(`Generated ${questions.length} questions for ${profile.name}`);
  }

  res.json({ company: profile, questionsGenerated: !!questions });
});

// GET /api/company/questions — return current questions (company-specific or default)
router.get('/questions', (req, res) => {
  if (currentQuestions) {
    res.json(currentQuestions.map(({ id, text, duration }) => ({ id, text, duration })));
  } else {
    // Fall back to default questions
    const { questions } = require('../services/questionBank');
    res.json(questions.map(({ id, text, duration }) => ({ id, text, duration })));
  }
});

// GET /api/company/questions/full — return full questions for scoring
router.get('/questions/full', (req, res) => {
  if (currentQuestions) {
    res.json(currentQuestions);
  } else {
    const { questions } = require('../services/questionBank');
    res.json(questions);
  }
});

module.exports = { router, getCurrentQuestions: () => currentQuestions };
