const express = require('express');
const router = express.Router();
const { evaluateAnswer } = require('../services/aiEvaluator');
const { questions: defaultQuestions } = require('../services/questionBank');
const { getCurrentQuestions } = require('./company');
const { saveInterviewResult, isConfigured: notionConfigured } = require('../services/notionService');
const { getCurrentCompany } = require('../services/companyProfile');

function getQuestions() {
  return getCurrentQuestions() || defaultQuestions;
}

// GET /api/questions — return current active questions
router.get('/questions', (req, res) => {
  const qs = getQuestions();
  res.json(qs.map(({ id, text, duration }) => ({ id, text, duration })));
});

// POST /api/score
// Body: { answers: [{questionId, transcript, reactionTime}], faceData: [...], audioData: [...], candidateName? }
router.post('/score', async (req, res) => {
  const { answers = [], faceData = [], audioData = [], candidateName } = req.body;

  try {
    // Evaluate each answer with Claude
    const questions = getQuestions();
    const evaluations = await Promise.all(
      answers.map(async (answer) => {
        const question = questions.find((q) => q.id === answer.questionId);
        if (!question) return { questionId: answer.questionId, relevance: 0, structure: 0, feedback: '質問が見つかりません' };
        const result = await evaluateAnswer(question, answer.transcript || '');
        return { questionId: answer.questionId, ...result };
      })
    );

    // Calculate browser-side metric averages from submitted data
    const avgFace = calcFaceMetrics(faceData);
    const avgAudio = calcAudioMetrics(audioData);
    const avgReactionTime = calcReactionTime(answers);
    const avgSpeechClarity = calcSpeechClarity(answers);

    // Build final 10 metrics
    const relevanceScore = avg(evaluations.map((e) => e.relevance));
    const structureScore = avg(evaluations.map((e) => e.structure));

    const metrics = {
      answerRelevance: Math.round(relevanceScore),
      responseSpeed: Math.round(avgReactionTime),
      speakingClarity: Math.round(avgSpeechClarity),
      voiceConfidence: Math.round(avgAudio.confidence),
      eyeContact: Math.round(avgFace.eyeContact),
      emotionalComposure: Math.round(avgFace.composure),
      stressLevel: Math.round(avgFace.stress),
      engagementLevel: Math.round(avgFace.engagement),
      communicationStructure: Math.round(structureScore),
      truthfulnessIndicator: Math.round(calcTruthfulness(avgFace, avgAudio, answers)),
    };

    const overallScore = Math.round(
      metrics.answerRelevance * 0.20 +
      metrics.responseSpeed * 0.07 +
      metrics.speakingClarity * 0.10 +
      metrics.voiceConfidence * 0.08 +
      metrics.eyeContact * 0.10 +
      metrics.emotionalComposure * 0.10 +
      (100 - metrics.stressLevel) * 0.08 +
      metrics.engagementLevel * 0.07 +
      metrics.communicationStructure * 0.12 +
      metrics.truthfulnessIndicator * 0.08
    );

    const grade = overallScore >= 90 ? 'S' : overallScore >= 80 ? 'A' : overallScore >= 70 ? 'B' : overallScore >= 55 ? 'C' : 'D';
    const feedbacks = evaluations.map((e) => ({ questionId: e.questionId, feedback: e.feedback }));

    // Save to Notion asynchronously (don't block response)
    let notionResult = null;
    if (notionConfigured()) {
      const company = getCurrentCompany();
      notionResult = await saveInterviewResult({
        candidateName: candidateName || '匿名',
        company,
        metrics,
        overallScore,
        grade,
        feedbacks,
      }).catch((err) => { console.error('Notion save error:', err.message); return null; });
    }

    res.json({
      metrics,
      overallScore,
      grade,
      feedbacks,
      notion: notionResult ? { saved: true, url: notionResult.url } : { saved: false },
    });
  } catch (err) {
    console.error('Scoring error:', err);
    res.status(500).json({ error: 'スコアリングに失敗しました' });
  }
});


// Helpers
function avg(arr) {
  if (!arr.length) return 50;
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}

function calcFaceMetrics(faceData) {
  if (!faceData.length) return { eyeContact: 60, composure: 60, stress: 40, engagement: 70 };
  const engagement = Math.min(100, (faceData.filter((f) => f.faceDetected).length / faceData.length) * 100);
  const expressionFrames = faceData.filter((f) => f.expressions);
  if (!expressionFrames.length) return { eyeContact: 60, composure: 60, stress: 40, engagement };

  const neutralRatio = avg(expressionFrames.map((f) => (f.expressions.neutral || 0) * 100));
  const fearRatio = avg(expressionFrames.map((f) => (f.expressions.fearful || 0) * 100));
  const angryRatio = avg(expressionFrames.map((f) => (f.expressions.angry || 0) * 100));
  const eyeContactRatio = avg(expressionFrames.map((f) => f.eyeContactScore || 60));

  return {
    eyeContact: Math.min(100, eyeContactRatio),
    composure: Math.min(100, neutralRatio * 1.2 + 30),
    stress: Math.min(100, (fearRatio + angryRatio) * 2),
    engagement: Math.min(100, engagement),
  };
}

function calcAudioMetrics(audioData) {
  if (!audioData.length) return { confidence: 65 };
  const volumes = audioData.map((a) => a.avgVolume || 0).filter((v) => v > 0);
  if (!volumes.length) return { confidence: 65 };
  const meanVol = avg(volumes);
  const variance = avg(volumes.map((v) => Math.pow(v - meanVol, 2)));
  const stability = Math.max(0, 100 - variance * 0.5);
  return { confidence: Math.min(100, Math.round(meanVol * 0.6 + stability * 0.4)) };
}

function calcReactionTime(answers) {
  if (!answers.length) return 70;
  const times = answers.map((a) => a.reactionTime || 3000);
  const avgMs = avg(times);
  // < 2s = 100, 2-4s = 80, 4-6s = 60, >6s = 40
  if (avgMs < 2000) return 95;
  if (avgMs < 4000) return 80;
  if (avgMs < 6000) return 65;
  return 45;
}

function calcSpeechClarity(answers) {
  if (!answers.length) return 60;
  const scores = answers.map((a) => {
    const text = a.transcript || '';
    if (!text) return 30;
    const fillerWords = (text.match(/えーと|えー|あのー|あの|まあ|ちょっと|なんか/g) || []).length;
    const words = text.split(/\s+/).filter((w) => w.length > 0).length;
    if (!words) return 30;
    const fillerRatio = fillerWords / words;
    const wpm = words / 0.75; // assume 45s answer
    const wpmScore = wpm > 100 && wpm < 200 ? 90 : wpm < 50 ? 50 : 70;
    const fillerScore = Math.max(0, 100 - fillerRatio * 300);
    return (wpmScore + fillerScore) / 2;
  });
  return avg(scores);
}

function calcTruthfulness(faceMetrics, audioMetrics, answers) {
  // High composure + low stress + good eye contact = higher truthfulness
  const base = (faceMetrics.composure * 0.4 + (100 - faceMetrics.stress) * 0.3 + faceMetrics.eyeContact * 0.3);
  // Penalize very short answers
  const shortAnswerPenalty = answers.filter((a) => (a.transcript || '').length < 20).length * 10;
  return Math.max(0, Math.min(100, base - shortAnswerPenalty));
}

module.exports = router;
