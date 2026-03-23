import React, { useState, useEffect } from 'react';
import PermissionPage from './pages/PermissionPage.jsx';
import InterviewRoom from './pages/InterviewRoom.jsx';
import ResultsPage from './pages/ResultsPage.jsx';
import { fetchQuestions, fetchCompany, loadCompanyFromUrl } from './services/api.js';

export default function App() {
  const [phase, setPhase] = useState('permission'); // permission | interview | results
  const [questions, setQuestions] = useState([]);
  const [company, setCompany] = useState(null);
  const [result, setResult] = useState(null);
  const [candidateName, setCandidateName] = useState('匿名');
  const [loading, setLoading] = useState(true);
  const [companyUrl, setCompanyUrl] = useState('');
  const [loadingCompany, setLoadingCompany] = useState(false);
  const [companyError, setCompanyError] = useState('');

  // Load default company + questions on mount
  useEffect(() => {
    Promise.all([fetchCompany(), fetchQuestions()])
      .then(([comp, qs]) => {
        setCompany(comp);
        setQuestions(qs);
      })
      .catch((err) => console.error('Init error:', err))
      .finally(() => setLoading(false));
  }, []);

  const handleLoadCompany = async () => {
    if (!companyUrl.trim()) return;
    setLoadingCompany(true);
    setCompanyError('');
    try {
      const { company: newCompany } = await loadCompanyFromUrl(companyUrl.trim());
      setCompany(newCompany);
      const qs = await fetchQuestions();
      setQuestions(qs);
    } catch (err) {
      setCompanyError('企業情報の読み込みに失敗しました。URLを確認してください。');
    } finally {
      setLoadingCompany(false);
    }
  };

  const handleStart = (name) => {
    setCandidateName(name || '匿名');
    setPhase('interview');
  };

  const handleComplete = (scoreResult) => {
    setResult(scoreResult);
    setPhase('results');
  };

  const handleRetry = () => {
    setResult(null);
    setPhase('permission');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-interview-bg flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-interview-accent/30 border-t-interview-accent rounded-full animate-spin mx-auto" />
          <p className="text-interview-muted">読み込み中...</p>
        </div>
      </div>
    );
  }

  if (phase === 'permission') {
    return (
      <div>
        {/* Company URL loader */}
        <div className="fixed top-4 right-4 z-50 w-64 sm:w-80 bg-interview-card border border-interview-border rounded-xl p-3 shadow-xl">
          <p className="text-xs text-interview-muted mb-2 font-medium">🏢 企業HPを読み込む（オプション）</p>
          <div className="flex gap-2">
            <input
              type="url"
              value={companyUrl}
              onChange={(e) => setCompanyUrl(e.target.value)}
              placeholder="https://example.com/about"
              className="flex-1 text-xs bg-interview-bg border border-interview-border rounded-lg px-2 py-1.5 text-interview-text placeholder:text-interview-muted focus:outline-none focus:border-interview-accent"
              onKeyDown={(e) => e.key === 'Enter' && handleLoadCompany()}
            />
            <button
              onClick={handleLoadCompany}
              disabled={loadingCompany || !companyUrl.trim()}
              className="px-3 py-1.5 text-xs bg-interview-accent hover:bg-interview-accentHover text-white rounded-lg disabled:opacity-50 transition-colors"
            >
              {loadingCompany ? '...' : '読込'}
            </button>
          </div>
          {companyError && <p className="text-xs text-red-400 mt-1">{companyError}</p>}
          {loadingCompany && (
            <p className="text-xs text-interview-accent mt-1 animate-pulse-slow">AIが企業情報を解析中...</p>
          )}
          {company && !loadingCompany && (
            <p className="text-xs text-green-400 mt-1">✓ {company.name} の質問を生成しました</p>
          )}
        </div>
        <PermissionPage onStart={handleStart} company={company} />
      </div>
    );
  }

  if (phase === 'interview') {
    return <InterviewRoom questions={questions} candidateName={candidateName} onComplete={handleComplete} />;
  }

  if (phase === 'results') {
    return <ResultsPage result={result} company={company} onRetry={handleRetry} />;
  }

  return null;
}
