const Anthropic = require('@anthropic-ai/sdk');
const https = require('https');
const http = require('http');

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// Default: Indeed Japan
const DEFAULT_COMPANY = {
  name: 'Indeed Japan',
  url: 'https://jp.indeed.com/about',
  description: 'Indeedは世界最大の求人検索エンジンで、求職者と企業をつなぐプラットフォームです。',
  values: ['We help people get jobs', 'Indeed.com is the #1 job site in the world', 'Transparency', 'Inclusion'],
  mission: 'より多くの人が働く機会に、公平にアクセスできる世界を目指す',
  industry: 'HR Tech / 採用プラットフォーム',
  keywords: ['求人', 'マッチング', 'テクノロジー', 'データ', 'HR', '採用', 'グローバル'],
};

// In-memory store (replace with DB in production)
let currentCompany = { ...DEFAULT_COMPANY };

function fetchUrl(url) {
  return new Promise((resolve, reject) => {
    const lib = url.startsWith('https') ? https : http;
    lib.get(url, { headers: { 'User-Agent': 'Mozilla/5.0' } }, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => resolve(data));
    }).on('error', reject);
  });
}

function stripHtml(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .substring(0, 4000)
    .trim();
}

async function extractCompanyProfile(url) {
  let pageText = '';
  try {
    const html = await fetchUrl(url);
    pageText = stripHtml(html);
  } catch (err) {
    console.error('Failed to fetch URL:', err.message);
    return null;
  }

  const prompt = `以下のWebページテキストから企業情報を抽出してください。JSON形式で返してください。

【Webページテキスト】
${pageText}

以下のJSON形式で返してください（情報がない場合は空文字か空配列）：
{
  "name": "会社名",
  "description": "会社の説明（1-2文）",
  "mission": "ミッション・ビジョン",
  "values": ["バリュー1", "バリュー2"],
  "industry": "業界・事業内容",
  "keywords": ["面接で重要なキーワード1", "キーワード2"]
}

JSONのみ返してください。`;

  try {
    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 512,
      messages: [{ role: 'user', content: prompt }],
    });
    const text = response.content[0].text.trim();
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) return null;
    return JSON.parse(match[0]);
  } catch (err) {
    console.error('Company extraction error:', err.message);
    return null;
  }
}

async function generateCompanyQuestions(company) {
  const prompt = `あなたは採用面接の専門家です。以下の企業情報をもとに、面接で使う質問を5つ生成してください。

【企業情報】
企業名: ${company.name}
業界: ${company.industry}
ミッション: ${company.mission}
バリュー: ${(company.values || []).join('、')}
キーワード: ${(company.keywords || []).join('、')}

以下のJSON形式で5つの質問を返してください：
[
  {
    "id": "q1",
    "text": "質問文（日本語）",
    "expectedKeywords": ["キーワード1", "キーワード2"],
    "idealAnswerHints": "理想的な回答のポイント",
    "duration": 45
  }
]

必須：
- q1: 自己紹介（必ず含める）
- q2: 困難を乗り越えた経験
- q3: チームワーク
- q4: キャリアビジョン
- q5: ${company.name}への志望動機・貢献（企業名を必ず入れる）

JSONのみ返してください。`;

  try {
    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 1024,
      messages: [{ role: 'user', content: prompt }],
    });
    const text = response.content[0].text.trim();
    const match = text.match(/\[[\s\S]*\]/);
    if (!match) return null;
    return JSON.parse(match[0]);
  } catch (err) {
    console.error('Question generation error:', err.message);
    return null;
  }
}

function getCurrentCompany() {
  return currentCompany;
}

function setCurrentCompany(company) {
  currentCompany = { ...company };
}

module.exports = {
  DEFAULT_COMPANY,
  extractCompanyProfile,
  generateCompanyQuestions,
  getCurrentCompany,
  setCurrentCompany,
};
