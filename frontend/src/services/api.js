const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

// Submit interview data for scoring
export async function submitInterview({ answers, faceData, audioData, candidateName }) {
  const res = await fetch(`${API_BASE}/api/score`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ answers, faceData, audioData, candidateName }),
  });
  if (!res.ok) throw new Error('スコアリングAPIエラー: ' + res.status);
  return res.json();
}

// Get current questions (company-specific or default)
export async function fetchQuestions() {
  const res = await fetch(`${API_BASE}/api/company/questions`);
  if (!res.ok) throw new Error('質問取得エラー: ' + res.status);
  return res.json();
}

// Get current company profile
export async function fetchCompany() {
  const res = await fetch(`${API_BASE}/api/company`);
  if (!res.ok) throw new Error('企業情報取得エラー: ' + res.status);
  return res.json();
}

// Load company from URL
export async function loadCompanyFromUrl(url) {
  const res = await fetch(`${API_BASE}/api/company/load`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url }),
  });
  if (!res.ok) throw new Error('企業読み込みエラー: ' + res.status);
  return res.json();
}
