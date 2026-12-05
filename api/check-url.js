export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const { url = '' } = req.body || {};
  let parsed;
  try {
    parsed = new URL(url);
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return res.status(200).json({ available: false, redirectChain: [] });
    }
  } catch {
    return res.status(200).json({ available: false, redirectChain: [] });
  }

  const redirectChain = [];
  let current = parsed.toString();
  try {
    for (let hop = 0; hop < 3; hop += 1) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3000);
      const resp = await fetch(current, {
        method: 'HEAD',
        redirect: 'manual',
        signal: controller.signal,
      }).finally(() => clearTimeout(timer));

      const location = resp.headers.get('location');
      if (resp.status >= 300 && resp.status < 400 && location) {
        const resolved = new URL(location, current).toString();
        redirectChain.push(resolved);
        current = resolved;
      } else {
        break;
      }
    }
    return res.status(200).json({ available: true, redirectChain, finalUrl: current });
  } catch {
    return res.status(200).json({ available: false, redirectChain });
  }
}
