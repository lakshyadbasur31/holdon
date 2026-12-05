import { callGemini, isGeminiConfigured } from './_gemini.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { transcriptSummary = '', detectedTactics = [], currentStage = 'NONE', localScore = 0 } = req.body || {};

  if (!isGeminiConfigured()) {
    return res.status(200).json({ available: false, fallback: true });
  }
  if (!transcriptSummary || typeof transcriptSummary !== 'string') {
    return res.status(400).json({ error: 'transcriptSummary string is required' });
  }

  try {
    const systemPrompt = `You are HoldOn Live's cybersecurity intervention assistant.
Frame predictions explicitly as possibilities ("Possible next move: ..."). Never ask for OTPs/PINs/passwords.
Return strict JSON: { "possibleNextMove": "Possible next move: ...", "contextualExplanation": "...", "recommendedAction": "..." }`;

    const result = await callGemini(
      systemPrompt,
      JSON.stringify({
        sanitizedTranscript: transcriptSummary.slice(0, 2500),
        detectedTactics,
        currentPlaybookStage: currentStage,
        localEstimatedScore: localScore,
      })
    );
    if (!result.available || !result.parsed) {
      return res.status(200).json({ available: false, fallback: true });
    }
    return res.status(200).json({ available: true, fallback: false, ...result.parsed });
  } catch {
    return res.status(200).json({ available: false, fallback: true });
  }
}
