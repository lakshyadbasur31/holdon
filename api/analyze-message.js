import { callGemini, isGeminiConfigured } from './_gemini.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { messageText = '', localCategories = [], localScore = 0 } = req.body || {};
  if (!isGeminiConfigured()) {
    return res.status(200).json({ available: false, fallback: true });
  }
  if (!messageText || typeof messageText !== 'string') {
    return res.status(400).json({ error: 'messageText string is required' });
  }

  try {
    const result = await callGemini(
      'Evaluate a user-shared SMS/chat message for scam indicators without inventing facts. Return JSON: { "summary": "...", "nextStep": "..." }',
      JSON.stringify({ sanitizedMessage: messageText.slice(0, 1500), localCategories, localScore })
    );
    if (!result.available || !result.parsed) {
      return res.status(200).json({ available: false, fallback: true });
    }
    return res.status(200).json({ available: true, fallback: false, ...result.parsed });
  } catch {
    return res.status(200).json({ available: false, fallback: true });
  }
}
