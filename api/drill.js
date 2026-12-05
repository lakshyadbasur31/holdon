import { callGemini, isGeminiConfigured } from './_gemini.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const { mode = 'next', scenarioTitle = 'Digital Arrest Scam', turn = 1, history = [], userResponse = '' } =
    req.body || {};

  if (!isGeminiConfigured()) {
    return res.status(200).json({ available: false, fallback: true });
  }

  try {
    if (mode === 'evaluate') {
      const result = await callGemini(
        'Evaluate a 6-turn scam awareness drill. Return strict JSON: { "coolHeadScore": 0-100, "tacticsIdentified": [], "missedWarnings": [], "safeDecisions": [], "feedback": "...", "nextTimeAdvice": "..." }',
        JSON.stringify({ scenarioTitle, turns: history.slice(0, 12) })
      );
      if (!result.available || !result.parsed) {
        return res.status(200).json({ available: false, fallback: true });
      }
      return res.status(200).json({ available: true, fallback: false, evaluation: result.parsed });
    }

    const result = await callGemini(
      `Simulate a fictional scammer in a 6-turn educational drill for "${scenarioTitle}". Never ask for real OTPs/passwords/bank details. Return strict JSON: { "scammerMessage": "...", "tacticsUsed": [], "turnFeedback": "...", "turnScore": 0-18 }`,
      JSON.stringify({ turn, userLatestResponse: String(userResponse || '').slice(0, 600), conversationHistory: history.slice(0, 12) })
    );
    if (!result.available || !result.parsed) {
      return res.status(200).json({ available: false, fallback: true });
    }
    return res.status(200).json({ available: true, fallback: false, ...result.parsed });
  } catch {
    return res.status(200).json({ available: false, fallback: true });
  }
}
