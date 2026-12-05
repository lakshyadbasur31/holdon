import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';

const TEST_PORT = 3099;
const srv = spawn('node', ['server/index.js'], {
  stdio: 'pipe',
  env: { ...process.env, PORT: String(TEST_PORT), GEMINI_API_KEY: '' },
});

try {
  await new Promise((r) => setTimeout(r, 1500));

  const health = await fetch(`http://localhost:${TEST_PORT}/api/health`).then((r) => r.json());
  assert.equal(health.status, 'ok');
  assert.equal(health.service, 'holdon-live-backend');
  assert.equal(health.geminiConfigured, false);

  const analyze = await fetch(`http://localhost:${TEST_PORT}/api/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ transcriptSummary: 'CBI officer asking for OTP' }),
  }).then((r) => r.json());
  assert.equal(analyze.available, false);
  assert.equal(analyze.fallback, true);

  const drill = await fetch(`http://localhost:${TEST_PORT}/api/drill`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mode: 'next', turn: 2, userResponse: 'I will verify independently.' }),
  }).then((r) => r.json());
  assert.equal(drill.available, false);
  assert.equal(drill.fallback, true);

  console.log('Backend API (no-key fallback) verification passed:', { health, analyze, drill });
} finally {
  srv.kill();
}
