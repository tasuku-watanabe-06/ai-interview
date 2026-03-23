import React from 'react';

const metricMeta = {
  answerRelevance:       { label: '回答の的確さ',     icon: '🎯', desc: '質問に対する回答の関連性・内容精度' },
  responseSpeed:         { label: '反応速度',         icon: '⚡', desc: '質問終了から回答開始までの速さ' },
  speakingClarity:       { label: '話の明確さ',       icon: '🗣️', desc: '語彙の明確さ・フィラー語の少なさ' },
  voiceConfidence:       { label: '声の自信',         icon: '🎵', desc: '音量の安定性・声の力強さ' },
  eyeContact:            { label: 'アイコンタクト',   icon: '👁️', desc: 'カメラ（面接官）への視線の割合' },
  emotionalComposure:    { label: '感情の安定性',     icon: '😌', desc: '落ち着いた表情・感情コントロール' },
  stressLevel:           { label: 'ストレス度',       icon: '💆', desc: '緊張・ストレスの表れの度合い（低いほど良い）' },
  engagementLevel:       { label: '関与度',           icon: '✨', desc: '面接への積極的な参加・存在感' },
  communicationStructure:{ label: '論理構成',         icon: '📊', desc: '回答の論理的な組み立て・構造' },
  truthfulnessIndicator: { label: '誠実さ指標',       icon: '🤝', desc: '誠実で一貫した態度の度合い' },
};

function getBarColor(score, key) {
  if (key === 'stressLevel') {
    // Lower stress = better
    if (score < 30) return '#22c55e';
    if (score < 60) return '#f59e0b';
    return '#ef4444';
  }
  if (score >= 80) return '#22c55e';
  if (score >= 60) return '#f59e0b';
  return '#ef4444';
}

export default function MetricCard({ metricKey, score, rank }) {
  const meta = metricMeta[metricKey] || { label: metricKey, icon: '📈', desc: '' };
  const barColor = getBarColor(score, metricKey);
  const displayScore = metricKey === 'stressLevel' ? 100 - score : score; // invert stress for display bar

  return (
    <div className="bg-interview-card border border-interview-border rounded-xl p-4 hover:border-interview-accent/30 transition-colors metric-glow">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="text-xl">{meta.icon}</span>
          <div>
            <p className="text-sm font-semibold text-interview-text">{meta.label}</p>
            <p className="text-xs text-interview-muted">{meta.desc}</p>
          </div>
        </div>
        <div className="text-right">
          <span className="text-2xl font-bold" style={{ color: barColor }}>{score}</span>
          <span className="text-interview-muted text-sm">/100</span>
        </div>
      </div>
      <div className="w-full h-2 bg-interview-border rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-1000 ease-out"
          style={{ width: `${displayScore}%`, backgroundColor: barColor }}
        />
      </div>
    </div>
  );
}
