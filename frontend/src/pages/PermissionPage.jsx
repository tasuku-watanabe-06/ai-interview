import React, { useState } from 'react';

export default function PermissionPage({ onStart, company }) {
  const [state, setState] = useState('idle'); // idle | requesting | countdown | error
  const [countdown, setCountdown] = useState(3);
  const [errorMsg, setErrorMsg] = useState('');
  const [candidateName, setCandidateName] = useState('');

  const handleStart = async () => {
    setState('requesting');
    try {
      // Test camera/mic access
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      stream.getTracks().forEach((t) => t.stop()); // stop test stream
      setState('countdown');
      let count = 3;
      setCountdown(count);
      const timer = setInterval(() => {
        count--;
        setCountdown(count);
        if (count <= 0) {
          clearInterval(timer);
          onStart(candidateName.trim() || '匿名');
        }
      }, 1000);
    } catch (err) {
      setState('error');
      setErrorMsg(err.message || 'カメラ・マイクへのアクセスが拒否されました');
    }
  };

  return (
    <div className="min-h-screen bg-interview-bg flex items-center justify-center p-6">
      <div className="max-w-lg w-full space-y-8 animate-fade-in">
        {/* Logo / Title */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-interview-accent/10 border border-interview-accent/30 mb-4">
            <span className="text-3xl">🎙️</span>
          </div>
          <h1 className="text-3xl font-bold text-interview-text">AI 面接官</h1>
          {company && (
            <p className="text-interview-muted">
              <span className="text-interview-accent font-medium">{company.name}</span> 採用面接
            </p>
          )}
        </div>

        {/* Company info */}
        {company && (
          <div className="bg-interview-card border border-interview-border rounded-xl p-4 space-y-2">
            <div className="flex items-center gap-2 text-sm">
              <span className="text-interview-accent">🏢</span>
              <span className="text-interview-muted">業界:</span>
              <span className="text-interview-text">{company.industry}</span>
            </div>
            <p className="text-sm text-interview-muted leading-relaxed">{company.mission}</p>
          </div>
        )}

        {/* Instructions */}
        <div className="bg-interview-card border border-interview-border rounded-xl p-5 space-y-3">
          <h2 className="font-semibold text-interview-text">面接について</h2>
          <ul className="space-y-2 text-sm text-interview-muted">
            <li className="flex items-start gap-2"><span className="text-interview-accent mt-0.5">📋</span>5つの質問に順番に答えてください</li>
            <li className="flex items-start gap-2"><span className="text-interview-accent mt-0.5">⏱️</span>各質問の回答時間は45秒です</li>
            <li className="flex items-start gap-2"><span className="text-interview-accent mt-0.5">📹</span>カメラとマイクを使用します（必須）</li>
            <li className="flex items-start gap-2"><span className="text-interview-accent mt-0.5">🎯</span>10の指標でリアルタイムスコアリングします</li>
            <li className="flex items-start gap-2"><span className="text-interview-accent mt-0.5">💡</span>明るい場所で、カメラを正面に置いてください</li>
          </ul>
        </div>

        {/* Candidate name input */}
        {state === 'idle' && (
          <div className="space-y-2">
            <label className="text-sm text-interview-muted font-medium">お名前（任意・Notionへの記録用）</label>
            <input
              type="text"
              value={candidateName}
              onChange={(e) => setCandidateName(e.target.value)}
              placeholder="例：山田 太郎"
              maxLength={50}
              className="w-full bg-interview-card border border-interview-border rounded-xl px-4 py-3 text-interview-text placeholder:text-interview-muted focus:outline-none focus:border-interview-accent transition-colors"
              onKeyDown={(e) => e.key === 'Enter' && handleStart()}
            />
          </div>
        )}

        {/* CTA */}
        {state === 'idle' && (
          <button
            onClick={handleStart}
            className="w-full py-4 bg-interview-accent hover:bg-interview-accentHover text-white font-bold text-lg rounded-xl transition-colors"
          >
            面接を開始する →
          </button>
        )}

        {state === 'requesting' && (
          <div className="w-full py-4 bg-interview-card border border-interview-border rounded-xl text-center text-interview-muted">
            <span className="animate-pulse-slow">カメラ・マイクの許可を確認中...</span>
          </div>
        )}

        {state === 'countdown' && (
          <div className="w-full py-6 bg-interview-accent/10 border border-interview-accent/30 rounded-xl text-center">
            <p className="text-interview-muted text-sm mb-2">面接が始まります</p>
            <span className="text-7xl font-black text-interview-accent animate-countdown block">{countdown}</span>
          </div>
        )}

        {state === 'error' && (
          <div className="space-y-3">
            <div className="w-full py-4 bg-red-500/10 border border-red-500/30 rounded-xl text-center text-red-400 text-sm">
              ⚠️ {errorMsg}
            </div>
            <button
              onClick={() => setState('idle')}
              className="w-full py-3 bg-interview-card border border-interview-border text-interview-text rounded-xl hover:border-interview-accent/30 transition-colors"
            >
              再試行
            </button>
          </div>
        )}

        <p className="text-center text-xs text-interview-muted">
          カメラ映像はブラウザ内でのみ使用されます。外部に送信されません。
        </p>
      </div>
    </div>
  );
}
