import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3001;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

app.use(cors());
app.use(express.json({ limit: '64kb' }));

function extractJsonFromGeminiText(rawText) {
  if (!rawText) return null;
  const fenced = rawText.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1] : rawText;
  try {
    return JSON.parse(candidate.trim());
  } catch {
    const start = candidate.indexOf('{');
    const end = candidate.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(candidate.slice(start, end + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

async function callGemini(systemPrompt, userPrompt) {
  if (!GEMINI_API_KEY) {
    return { available: false, reason: 'missing_key' };
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    GEMINI_MODEL
  )}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: systemPrompt }],
      },
      contents: [
        {
          role: 'user',
          parts: [{ text: userPrompt }],
        },
      ],
      generationConfig: {
        temperature: 0.4,
        maxOutputTokens: 700,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Gemini HTTP ${response.status}: ${errText.slice(0, 200)}`);
  }

  const payload = await response.json();
  const text = payload?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  const parsed = extractJsonFromGeminiText(text);
  return { available: true, parsed, rawText: text };
}

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'holdon-live-backend',
    geminiConfigured: Boolean(GEMINI_API_KEY),
    model: GEMINI_MODEL,
    privacyPolicy: 'No transcripts or audio are persisted server-side.',
  });
});

/**
 * Optional contextual scam analysis endpoint.
 * Never persists transcripts. Always frames predictions as possibilities.
 */
app.post('/api/analyze', async (req, res) => {
  const { transcriptSummary = '', detectedTactics = [], currentStage = 'NONE', localScore = 0 } = req.body || {};

  if (!GEMINI_API_KEY) {
    return res.json({
      available: false,
      fallback: true,
      message: 'Gemini API key is not configured on the server. Local detection engine remains active.',
    });
  }

  if (!transcriptSummary || typeof transcriptSummary !== 'string') {
    return res.status(400).json({ error: 'transcriptSummary string is required' });
  }

  try {
    const systemPrompt = `You are HoldOn Live's cybersecurity intervention assistant.
Analyze the sanitized call transcript snippet and local signals.
Rules:
1. Never claim 100% certainty. Frame predictions explicitly as possibilities ("Possible next move: ...").
2. Keep advice calm, clear, and accessible for stressed or elderly users.
3. Never ask for OTPs, PINs, passwords, or banking details.
4. Return strict JSON with keys:
{
  "possibleNextMove": "Possible next move: ...",
  "contextualExplanation": "1-2 sentence plain-language explanation",
  "recommendedAction": "1 clear safe step"
}`;

    const userPrompt = JSON.stringify({
      sanitizedTranscript: transcriptSummary.slice(0, 2500),
      detectedTactics,
      currentPlaybookStage: currentStage,
      localEstimatedScore: localScore,
    });

    const result = await callGemini(systemPrompt, userPrompt);
    if (!result.available || !result.parsed) {
      return res.json({ available: false, fallback: true });
    }

    return res.json({
      available: true,
      fallback: false,
      possibleNextMove: result.parsed.possibleNextMove,
      contextualExplanation: result.parsed.contextualExplanation,
      recommendedAction: result.parsed.recommendedAction,
    });
  } catch (err) {
    console.error('[/api/analyze] Gemini fallback triggered:', err.message);
    return res.json({ available: false, fallback: true, message: 'Using local detection fallback.' });
  }
});

/**
 * Interactive 6-turn AI Drill Mode endpoint.
 * Falls back cleanly when Gemini credentials are unavailable.
 */
app.post('/api/drill', async (req, res) => {
  const { mode = 'next', scenarioTitle = 'Digital Arrest Scam', turn = 1, history = [], userResponse = '' } =
    req.body || {};

  if (!GEMINI_API_KEY) {
    return res.json({
      available: false,
      fallback: true,
      message: 'Gemini API key not configured; running deterministic training drill.',
    });
  }

  try {
    if (mode === 'evaluate') {
      const systemPrompt = `You are a cybersecurity educator evaluating a user's 6-turn scam awareness drill.
Return strict JSON:
{
  "coolHeadScore": 0-100 integer,
  "tacticsIdentified": ["list of 2-4 tactics they handled or noticed"],
  "missedWarnings": ["list of 1-3 missed signs, or empty if none"],
  "safeDecisions": ["list of 2-3 good actions taken"],
  "feedback": "2-3 sentence personalised encouraging evaluation",
  "nextTimeAdvice": "1-2 actionable takeaways for next time"
}`;

      const userPrompt = JSON.stringify({
        scenarioTitle,
        turns: history.slice(0, 12),
      });

      const result = await callGemini(systemPrompt, userPrompt);
      if (!result.available || !result.parsed) {
        return res.json({ available: false, fallback: true });
      }
      return res.json({ available: true, fallback: false, evaluation: result.parsed });
    }

    const systemPrompt = `You are simulating a fictional scammer in an educational 6-turn training drill for "${scenarioTitle}".
Rules:
1. NEVER ask the user to enter real OTPs, passwords, Aadhaar, or bank credentials. Use fictional phrasing like "a test verification code" or generic requests.
2. Gradually escalate pressure across turns 1 to 6:
   Turn 1: Authority claim
   Turn 2: Accusation / emergency
   Turn 3: Urgency / countdown
   Turn 4: Secrecy / isolation
   Turn 5: Verification / screen share / fictional code request
   Turn 6: Payment / safe-account demand
3. Also briefly assess the user's latest reply (if provided) without breaking character in the scammer line.
4. Return strict JSON:
{
  "scammerMessage": "1-2 sentences in character",
  "tacticsUsed": ["Authority", "Urgency"],
  "turnFeedback": "Brief 1-sentence coaching note on the user's previous response",
  "turnScore": 0-18 integer
}`;

    const userPrompt = JSON.stringify({
      turn,
      userLatestResponse: String(userResponse || '').slice(0, 600),
      conversationHistory: history.slice(0, 12),
    });

    const result = await callGemini(systemPrompt, userPrompt);
    if (!result.available || !result.parsed) {
      return res.json({ available: false, fallback: true });
    }

    return res.json({
      available: true,
      fallback: false,
      scammerMessage: result.parsed.scammerMessage,
      tacticsUsed: result.parsed.tacticsUsed || [],
      turnFeedback: result.parsed.turnFeedback || '',
      turnScore: Number(result.parsed.turnScore) || 10,
    });
  } catch (err) {
    console.error('[/api/drill] Gemini fallback triggered:', err.message);
    return res.json({ available: false, fallback: true });
  }
});

app.listen(PORT, () => {
  console.log(`HoldOn Live backend listening on http://localhost:${PORT} (Gemini configured: ${Boolean(GEMINI_API_KEY)})`);
});
