import React from 'react';

export default function ProgressIndicator({ current, total, completed }) {
  return (
    <div className="flex items-center gap-2">
      {Array.from({ length: total }).map((_, i) => (
        <div key={i} className="flex items-center gap-2">
          <div
            className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300 ${
              completed[i]
                ? 'bg-interview-success text-white'
                : i === current
                ? 'bg-interview-accent text-white ring-2 ring-interview-accent/30'
                : 'bg-interview-border text-interview-muted'
            }`}
          >
            {completed[i] ? '✓' : i + 1}
          </div>
          {i < total - 1 && (
            <div className={`h-0.5 w-6 transition-all duration-300 ${completed[i] ? 'bg-interview-success' : 'bg-interview-border'}`} />
          )}
        </div>
      ))}
    </div>
  );
}
