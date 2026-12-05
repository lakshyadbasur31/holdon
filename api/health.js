import { getGeminiModel, isGeminiConfigured } from './_gemini.js';

export default function handler(_req, res) {
  res.status(200).json({
    status: 'ok',
    service: 'holdon-live-vercel-api',
    geminiConfigured: isGeminiConfigured(),
    model: getGeminiModel(),
    privacyPolicy: 'No transcripts or audio are persisted server-side.',
  });
}
