import React from 'react';

const gradeConfig = {
  S: { color: '#a78bfa', bg: 'rgba(167,139,250,0.1)', border: 'rgba(167,139,250,0.3)', label: '最優秀' },
  A: { color: '#22c55e', bg: 'rgba(34,197,94,0.1)', border: 'rgba(34,197,94,0.3)', label: '優秀' },
  B: { color: '#6366f1', bg: 'rgba(99,102,241,0.1)', border: 'rgba(99,102,241,0.3)', label: '良好' },
  C: { color: '#f59e0b', bg: 'rgba(245,158,11,0.1)', border: 'rgba(245,158,11,0.3)', label: '普通' },
  D: { color: '#ef4444', bg: 'rgba(239,68,68,0.1)', border: 'rgba(239,68,68,0.3)', label: '要改善' },
};

export default function ScoreGrade({ grade, overallScore }) {
  const config = gradeConfig[grade] || gradeConfig['C'];
  return (
    <div
      className="flex flex-col items-center justify-center rounded-2xl p-6 border-2"
      style={{ background: config.bg, borderColor: config.border }}
    >
      <div className="text-7xl font-black mb-1" style={{ color: config.color }}>{grade}</div>
      <div className="text-3xl font-bold text-interview-text mb-1">{overallScore}<span className="text-interview-muted text-lg">/100</span></div>
      <div className="text-sm font-medium" style={{ color: config.color }}>{config.label}</div>
    </div>
  );
}
