import React, { useState } from 'react';
import ScoreGrade from '../components/ScoreGrade.jsx';
import MetricCard from '../components/MetricCard.jsx';
import RadarChart from '../components/RadarChart.jsx';

const METRIC_KEYS = [
  'answerRelevance', 'responseSpeed', 'speakingClarity', 'voiceConfidence',
  'eyeContact', 'emotionalComposure', 'stressLevel', 'engagementLevel',
  'communicationStructure', 'truthfulnessIndicator',
];

export default function ResultsPage({ result, company, onRetry }) {
  const { metrics, overallScore, grade, feedbacks = [], notion } = result;
  const [showFeedback, setShowFeedback] = useState(false);

  return (
    <div className="min-h-screen bg-interview-bg">
      {/* Notion save banner */}
      {notion?.saved && (
        <div className="bg-green-500/10 border-b border-green-500/20 px-6 py-2 flex items-center justify-between">
          <span className="text-sm text-green-400 flex items-center gap-2">
            <span>✅</span>
            <span>Notionに保存しました</span>
          </span>
          {notion.url && (
            <a
              href={notion.url}
              target="_blank"
              rel="noreferrer"
              className="text-xs text-green-400 underline hover:text-green-300"
            >
              Notionで開く →
            </a>
          )}
        </div>
      )}

      {/* Header */}
      <div className="sticky top-0 z-10 bg-interview-bg/90 backdrop-blur border-b border-interview-border px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-xl">🎙️</span>
          <span className="font-semibold text-interview-text">面接結果</span>
          {company && <span className="text-interview-muted text-sm">— {company.name}</span>}
        </div>
        <button
          onClick={onRetry}
          className="px-4 py-2 text-sm bg-interview-card border border-interview-border text-interview-muted hover:text-interview-text hover:border-interview-accent/30 rounded-lg transition-colors"
        >
          もう一度受ける
        </button>
      </div>

      <div className="max-w-5xl mx-auto p-6 space-y-8 animate-fade-in">
        {/* Score summary row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Grade */}
          <ScoreGrade grade={grade} overallScore={overallScore} />

          {/* Radar chart */}
          <div className="md:col-span-2 bg-interview-card border border-interview-border rounded-2xl p-6 flex items-center justify-center">
            <div>
              <h3 className="text-sm font-medium text-interview-muted mb-4 text-center">スコアレーダー</h3>
              <RadarChart metrics={metrics} size={280} />
            </div>
          </div>
        </div>

        {/* Feedback toggle */}
        {feedbacks.length > 0 && (
          <div className="bg-interview-card border border-interview-border rounded-xl overflow-hidden">
            <button
              onClick={() => setShowFeedback(!showFeedback)}
              className="w-full px-6 py-4 flex items-center justify-between hover:bg-interview-border/30 transition-colors"
            >
              <span className="font-semibold text-interview-text">📝 各質問へのフィードバック</span>
              <span className="text-interview-muted">{showFeedback ? '▲' : '▼'}</span>
            </button>
            {showFeedback && (
              <div className="px-6 pb-4 space-y-3 border-t border-interview-border pt-4">
                {feedbacks.map((fb, i) => (
                  <div key={fb.questionId} className="flex gap-3 text-sm">
                    <span className="w-6 h-6 rounded-full bg-interview-accent/20 text-interview-accent flex items-center justify-center text-xs font-bold flex-shrink-0">{i + 1}</span>
                    <p className="text-interview-muted">{fb.feedback}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 10 metric cards */}
        <div>
          <h3 className="text-sm font-medium text-interview-muted mb-4">10項目の評価</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {METRIC_KEYS.map((key, i) => (
              <MetricCard key={key} metricKey={key} score={metrics[key] || 0} rank={i + 1} />
            ))}
          </div>
        </div>

        {/* Action */}
        <div className="text-center pb-8">
          <p className="text-interview-muted text-sm mb-4">
            このスコアは参考値です。実際の採用判断は総合的な評価に基づきます。
          </p>
          <button
            onClick={onRetry}
            className="px-8 py-3 bg-interview-accent hover:bg-interview-accentHover text-white font-semibold rounded-xl transition-colors"
          >
            再度受ける
          </button>
        </div>
      </div>
    </div>
  );
}
