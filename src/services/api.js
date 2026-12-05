const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

async function fetchWithTimeout(url, options = {}, timeoutMs = 8000) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(`${API_BASE}${url}`, {
      ...options,
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return await response.json();
  } finally {
    clearTimeout(id);
  }
}

export async function checkBackendHealth() {
  try {
    return await fetchWithTimeout('/api/health', { method: 'GET' }, 4000);
  } catch {
    return { status: 'offline', geminiConfigured: false };
  }
}

export async function requestContextualAnalysis(payload) {
  try {
    return await fetchWithTimeout(
      '/api/analyze',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      },
      9000
    );
  } catch {
    return { available: false, fallback: true };
  }
}

export async function requestDrillTurn(payload) {
  try {
    return await fetchWithTimeout(
      '/api/drill',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      },
      10000
    );
  } catch {
    return { available: false, fallback: true };
  }
}
