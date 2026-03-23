import React, { useEffect, useState } from 'react';

export default function QuestionCard({ question, questionIndex, totalQuestions, timeLeft, totalTime, isRecording, phase }) {
  const progress = totalTime > 0 ? (timeLeft / totalTime) * 100 : 0;
  const barColor = progress > 50 ? '#22c55e' : progress > 25 ? '#f59e0b' : '#ef4444';

  return (
    <div className="flex flex-col h-full gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-full bg-interview-accent flex items-center justify-center text-xs font-bold text-white">
            {questionIndex + 1}
          </div>
          <span className="text-interview-muted text-sm">質問 {questionIndex + 1} / {totalQuestions}</span>
        </div>
        {phase === 'reading' && (
          <span className="text-xs text-interview-accent animate-pulse-slow">📢 読み上げ中...</span>
        )}
        {phase === 'answering' && (
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-red-500 recording-dot" />
            <span className="text-xs text-red-400 font-medium">回答中</span>
          </div>
        )}
      </div>

      {/* Question text */}
      <div className="flex-1 bg-interview-card border border-interview-border rounded-xl p-6 flex flex-col justify-center">
        <p className="text-xl font-medium text-interview-text leading-relaxed">
          {question?.text || '読み込み中...'}
        </p>
      </div>

      {/* Timer */}
      {phase === 'answering' && (
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-interview-muted">残り時間</span>
            <span className={`font-bold tabular-nums ${timeLeft <= 10 ? 'text-red-400' : 'text-interview-text'}`}>
              {timeLeft}秒
            </span>
          </div>
          <div className="w-full h-2 bg-interview-border rounded-full overflow-hidden">
            <div
              className="h-full rounded-full timer-bar"
              style={{ width: `${progress}%`, backgroundColor: barColor }}
            />
          </div>
        </div>
      )}

      {/* Hint */}
      {phase === 'reading' && (
        <div className="bg-interview-accent/10 border border-interview-accent/20 rounded-lg p-3 text-sm text-interview-accent">
          💡 質問をよく聞いて、具体的なエピソードを交えて答えましょう
        </div>
      )}

      {phase === 'answering' && (
        <div className="bg-interview-card border border-interview-border rounded-lg p-3 text-sm text-interview-muted">
          🎙️ マイクに向かってはっきりと話してください。回答が終わったら自然に止めてください。
        </div>
      )}
    </div>
  );
}
