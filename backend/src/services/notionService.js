const { Client } = require('@notionhq/client');
const fs = require('fs');
const path = require('path');

// Cache file to store the auto-created database ID
const CACHE_FILE = path.join(__dirname, '../../.notion-db-id');

let notion = null;
let cachedDbId = null;

function getClient() {
  if (!notion && process.env.NOTION_TOKEN) {
    notion = new Client({ auth: process.env.NOTION_TOKEN });
  }
  return notion;
}

function loadCachedDbId() {
  if (cachedDbId) return cachedDbId;
  try {
    if (fs.existsSync(CACHE_FILE)) {
      cachedDbId = fs.readFileSync(CACHE_FILE, 'utf8').trim();
      console.log('📓 Notion DB ID loaded from cache:', cachedDbId);
    }
  } catch {}
  return cachedDbId;
}

function saveCachedDbId(id) {
  cachedDbId = id;
  try { fs.writeFileSync(CACHE_FILE, id); } catch {}
}

async function getOrCreateDatabase() {
  const client = getClient();
  if (!client) return null;

  // 1. Check env
  if (process.env.NOTION_DATABASE_ID) return process.env.NOTION_DATABASE_ID;

  // 2. Check cache file
  const cached = loadCachedDbId();
  if (cached) return cached;

  // 3. Auto-create using parent page
  const parentId = process.env.NOTION_PARENT_PAGE_ID;
  if (!parentId) {
    console.warn('⚠️  Notion: NOTION_PARENT_PAGE_ID not set — cannot auto-create database');
    return null;
  }

  try {
    console.log('📓 Creating Notion database in page:', parentId);
    const db = await client.databases.create({
      parent: { type: 'page_id', page_id: parentId },
      icon: { type: 'emoji', emoji: '🎙️' },
      title: [{ type: 'text', text: { content: 'AI面接スコア記録' } }],
      properties: {
        // Title (required by Notion)
        '受験者名': { title: {} },
        '受験日時': { date: {} },
        '企業名': { rich_text: {} },
        '総合スコア': { number: { format: 'number' } },
        '等級': {
          select: {
            options: [
              { name: 'S', color: 'purple' },
              { name: 'A', color: 'green' },
              { name: 'B', color: 'blue' },
              { name: 'C', color: 'yellow' },
              { name: 'D', color: 'red' },
            ],
          },
        },
        '回答の的確さ': { number: { format: 'number' } },
        '反応速度': { number: { format: 'number' } },
        '話の明確さ': { number: { format: 'number' } },
        '声の自信': { number: { format: 'number' } },
        'アイコンタクト': { number: { format: 'number' } },
        '感情の安定性': { number: { format: 'number' } },
        'ストレス度': { number: { format: 'number' } },
        '関与度': { number: { format: 'number' } },
        '論理構成': { number: { format: 'number' } },
        '誠実さ指標': { number: { format: 'number' } },
        'フィードバック': { rich_text: {} },
      },
    });

    saveCachedDbId(db.id);
    console.log('✅ Notion database created:', db.id);
    console.log('   URL: https://notion.so/' + db.id.replace(/-/g, ''));
    return db.id;
  } catch (err) {
    console.error('❌ Notion DB creation failed:', err.message);
    return null;
  }
}

async function saveInterviewResult({ candidateName, company, metrics, overallScore, grade, feedbacks }) {
  const client = getClient();
  if (!client) {
    console.log('ℹ️  Notion: no token configured, skipping save');
    return null;
  }

  const dbId = await getOrCreateDatabase();
  if (!dbId) return null;

  const feedbackText = (feedbacks || []).map((f, i) => `Q${i + 1}: ${f.feedback}`).join('\n');
  const now = new Date().toISOString().split('T')[0]; // YYYY-MM-DD

  try {
    const page = await client.pages.create({
      parent: { database_id: dbId },
      properties: {
        '受験者名': { title: [{ text: { content: candidateName || '匿名' } }] },
        '受験日時': { date: { start: now } },
        '企業名': { rich_text: [{ text: { content: company?.name || '' } }] },
        '総合スコア': { number: overallScore },
        '等級': { select: { name: grade } },
        '回答の的確さ': { number: metrics.answerRelevance },
        '反応速度': { number: metrics.responseSpeed },
        '話の明確さ': { number: metrics.speakingClarity },
        '声の自信': { number: metrics.voiceConfidence },
        'アイコンタクト': { number: metrics.eyeContact },
        '感情の安定性': { number: metrics.emotionalComposure },
        'ストレス度': { number: metrics.stressLevel },
        '関与度': { number: metrics.engagementLevel },
        '論理構成': { number: metrics.communicationStructure },
        '誠実さ指標': { number: metrics.truthfulnessIndicator },
        'フィードバック': { rich_text: [{ text: { content: feedbackText.slice(0, 2000) } }] },
      },
    });

    console.log('✅ Saved to Notion:', page.id);
    return { pageId: page.id, url: page.url };
  } catch (err) {
    console.error('❌ Notion save failed:', err.message);
    return null;
  }
}

function isConfigured() {
  return !!process.env.NOTION_TOKEN;
}

module.exports = { saveInterviewResult, getOrCreateDatabase, isConfigured };
