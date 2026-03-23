import React from 'react';

const METRICS = [
  { key: 'answerRelevance', label: '回答精度' },
  { key: 'responseSpeed', label: '反応速度' },
  { key: 'speakingClarity', label: '話の明確さ' },
  { key: 'voiceConfidence', label: '声の自信' },
  { key: 'eyeContact', label: 'アイコンタクト' },
  { key: 'emotionalComposure', label: '感情安定' },
  { key: 'stressLevel', label: 'ストレス低さ', invert: true },
  { key: 'engagementLevel', label: '関与度' },
  { key: 'communicationStructure', label: '論理構成' },
  { key: 'truthfulnessIndicator', label: '誠実さ' },
];

function polarToCartesian(cx, cy, r, angle) {
  const rad = (angle - 90) * (Math.PI / 180);
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

export default function RadarChart({ metrics, size = 300 }) {
  const cx = size / 2;
  const cy = size / 2;
  const maxR = size / 2 - 40;
  const n = METRICS.length;
  const step = 360 / n;

  // Grid circles
  const gridLevels = [0.25, 0.5, 0.75, 1.0];

  // Data polygon
  const dataPoints = METRICS.map((m, i) => {
    let val = (metrics[m.key] || 0) / 100;
    if (m.invert) val = 1 - val;
    const angle = i * step;
    return polarToCartesian(cx, cy, val * maxR, angle);
  });
  const dataPath = dataPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ') + ' Z';

  // Axis lines and labels
  const axes = METRICS.map((m, i) => {
    const angle = i * step;
    const outer = polarToCartesian(cx, cy, maxR, angle);
    const labelPos = polarToCartesian(cx, cy, maxR + 22, angle);
    return { ...m, outer, labelPos };
  });

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {/* Grid circles */}
      {gridLevels.map((level) => {
        const gridPoints = METRICS.map((_, i) => {
          const angle = i * step;
          return polarToCartesian(cx, cy, level * maxR, angle);
        });
        const gridPath = gridPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ') + ' Z';
        return <path key={level} d={gridPath} fill="none" stroke="#2a2d3e" strokeWidth="1" />;
      })}

      {/* Axis lines */}
      {axes.map((axis) => (
        <line
          key={axis.key}
          x1={cx} y1={cy}
          x2={axis.outer.x} y2={axis.outer.y}
          stroke="#2a2d3e" strokeWidth="1"
        />
      ))}

      {/* Data polygon */}
      <path d={dataPath} fill="rgba(99,102,241,0.2)" stroke="#6366f1" strokeWidth="2" strokeLinejoin="round" />

      {/* Data points */}
      {dataPoints.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r="3" fill="#6366f1" />
      ))}

      {/* Labels */}
      {axes.map((axis) => {
        const isLeft = axis.labelPos.x < cx - 5;
        const isRight = axis.labelPos.x > cx + 5;
        const textAnchor = isLeft ? 'end' : isRight ? 'start' : 'middle';
        return (
          <text
            key={axis.key}
            x={axis.labelPos.x}
            y={axis.labelPos.y + 4}
            textAnchor={textAnchor}
            fontSize="10"
            fill="#94a3b8"
          >
            {axis.label}
          </text>
        );
      })}

      {/* Center dot */}
      <circle cx={cx} cy={cy} r="3" fill="#2a2d3e" />
    </svg>
  );
}
