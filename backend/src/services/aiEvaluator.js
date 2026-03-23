const Anthropic = require('@anthropic-ai/sdk');

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

async function evaluateAnswer(question, transcript) {
  if (!transcript || transcript.trim().length < 5) {
    return { relevance: 0, structure: 0, feedback: '回答が検出されませんでした。' };
  }

  const prompt = `あなたは採用面接の専門評価者です。以下の面接質問と候補者の回答を評価してください。

【質問】
${question.text}

【期待されるキーワード・要素】
${question.expectedKeywords.join('、')}

【評価のポイント】
${question.idealAnswerHints}

【候補者の回答（音声文字起こし）】
${transcript}

以下の2つの観点でそれぞれ0〜100点で評価し、JSONで返してください：

1. relevance (回答の的確さ): 質問の意図を理解し、期待キーワードを含む適切な内容かどうか
2. structure (論理構成): 回答が構造的（状況→行動→結果 等）で分かりやすいかどうか
3. feedback: 簡潔な日本語フィードバック（50文字以内）

必ずJSON形式のみで返してください：
{"relevance": 数値, "structure": 数値, "feedback": "テキスト"}`;

  try {
    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 256,
      messages: [{ role: 'user', content: prompt }],
    });

    const text = response.content[0].text.trim();
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('No JSON in response');
    return JSON.parse(jsonMatch[0]);
  } catch (err) {
    console.error('AI evaluation error:', err.message);
    return { relevance: 50, structure: 50, feedback: '評価に失敗しました。' };
  }
}

module.exports = { evaluateAnswer };
