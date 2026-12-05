/**
 * HoldOn Live — Link & Website Safety Scanner
 * Analyses URL signals honestly without ever auto-opening suspicious URLs
 * or claiming that HTTPS guarantees legitimacy.
 */

const SHORTENER_HOSTS = new Set([
  'bit.ly',
  'tinyurl.com',
  't.co',
  'goo.gl',
  'ow.ly',
  'is.gd',
  'buff.ly',
  'rebrand.ly',
  'cutt.ly',
  'rb.gy',
  'tiny.cc',
]);

const SUSPICIOUS_TLDS = ['.xyz', '.top', '.club', '.click', '.tk', '.ml', '.ga', '.cf', '.gq', '.vip', '.work', '.loan'];

const KNOWN_OFFICIAL_DOMAINS = [
  'sbi.co.in',
  'onlinesbi.sbi',
  'hdfcbank.com',
  'icicibank.com',
  'axisbank.com',
  'rbi.org.in',
  'cybercrime.gov.in',
  'sancharsaathi.gov.in',
  'incometax.gov.in',
  'uidai.gov.in',
  'india.gov.in',
  'paytm.com',
  'phonepe.com',
  'amazon.in',
  'flipkart.com',
];

const BRAND_TOKENS = ['sbi', 'hdfc', 'icici', 'axis', 'rbi', 'paytm', 'phonepe', 'gpay', 'uidai', 'aadhaar', 'fedex', 'dhl', 'indiapost', 'amazon', 'flipkart', 'kbc', 'trai', 'epfo'];

const LOCAL_KNOWN_MALICIOUS_HOSTS = {
  'sbi-kyc-update-verify.xyz': 'Known simulated phishing domain pattern targeting SBI KYC.',
  'rbi-safe-custody-portal.top': 'Known simulated digital-arrest / safe-account phishing domain.',
  'fedex-customs-clearance.click': 'Known simulated parcel phishing domain.',
};

export function normalizeUrlInput(raw) {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function analyzeUrl(rawUrl, externalReputation = null) {
  const normalized = normalizeUrlInput(rawUrl);
  if (!normalized) {
    return {
      valid: false,
      verdict: 'Enter a URL to inspect',
      riskLevel: 'LOW',
      signals: [],
      httpsStatus: 'Unknown',
      httpsNote: 'HTTPS only encrypts traffic—scam websites can also use HTTPS.',
      warning: '',
    };
  }

  let parsed;
  try {
    parsed = new URL(normalized);
  } catch {
    return {
      valid: false,
      verdict: 'Suspicious',
      riskLevel: 'HIGH',
      signals: ['The entered text is not a valid standard web URL structure.'],
      httpsStatus: 'Invalid URL',
      httpsNote: 'Do not open malformed or obfuscated links.',
      warning: 'Malformed link detected. Do not open it.',
    };
  }

  const host = parsed.hostname.toLowerCase();
  const fullPath = `${parsed.pathname}${parsed.search}`.toLowerCase();
  const isHttps = parsed.protocol === 'https:';
  const signals = [];
  let riskPoints = 0;

  if (!isHttps) {
    riskPoints += 2;
    signals.push('Uses unencrypted HTTP (not HTTPS).');
  } else {
    signals.push('Uses HTTPS encryption—note that HTTPS does NOT prove a site is legitimate or safe.');
  }

  // Known malicious check (only when backed by local reference DB or legitimate API)
  const localMalicious = LOCAL_KNOWN_MALICIOUS_HOSTS[host];
  if (localMalicious) {
    riskPoints += 6;
    signals.push(`Known malicious reference match: ${localMalicious}`);
  }
  if (externalReputation?.malicious) {
    riskPoints += 6;
    signals.push(`External phishing reputation match: ${externalReputation.detail || 'Flagged malicious'}.`);
  }

  // IP address host
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
    riskPoints += 4;
    signals.push('Uses a raw numeric IP address instead of an official domain name.');
  }

  // Userinfo @ trick
  if (parsed.username || parsed.password || normalized.includes('@')) {
    riskPoints += 4;
    signals.push('Contains "@" credential/redirect obfuscation in the URL.');
  }

  // Punycode / homograph
  if (host.includes('xn--')) {
    riskPoints += 3;
    signals.push('Uses punycode (xn--) characters which can mimic lookalike domains.');
  }

  // Shortened URL
  if (SHORTENER_HOSTS.has(host)) {
    riskPoints += 2.5;
    signals.push(`Shortened URL (${host}) hides the final destination website.`);
  }

  // Suspicious TLD
  const badTld = SUSPICIOUS_TLDS.find((tld) => host.endsWith(tld));
  if (badTld) {
    riskPoints += 2.5;
    signals.push(`Uses high-risk/commonly abused domain extension (${badTld}).`);
  }

  // Lookalike / brand impersonation check
  const isOfficial = KNOWN_OFFICIAL_DOMAINS.some((d) => host === d || host.endsWith(`.${d}`));
  if (!isOfficial) {
    const matchedBrand = BRAND_TOKENS.find((brand) => host.includes(brand) || fullPath.includes(brand));
    if (matchedBrand) {
      riskPoints += 3.5;
      signals.push(`Lookalike / brand-impersonation signal: mentions "${matchedBrand}" on an unofficial domain (${host}).`);
    }
  }

  // Excessive subdomains or hyphens
  if (host.split('.').length >= 4 || (host.match(/-/g) || []).length >= 3) {
    riskPoints += 1.5;
    signals.push('Unusual multi-hyphen or deeply nested subdomain structure.');
  }

  // Suspicious keywords or APK in path
  if (/\b(kyc|verify|update|login|secure|account|otp|refund|prize|claim)\b/i.test(fullPath) && !isOfficial) {
    riskPoints += 1.5;
    signals.push('Path contains credential/KYC/claim keywords on an unverified domain.');
  }
  if (/\.apk(\?|$)/i.test(fullPath)) {
    riskPoints += 4;
    signals.push('Points directly to an Android APK installer download—high malware risk.');
  }

  let verdict = 'Safe-looking but unverified';
  let riskLevel = 'LOW';

  if (localMalicious || externalReputation?.malicious) {
    verdict = 'Known malicious';
    riskLevel = 'CRITICAL';
  } else if (riskPoints >= 3.5) {
    verdict = 'Suspicious';
    riskLevel = riskPoints >= 6 ? 'HIGH' : 'CAUTION';
  } else if (isOfficial) {
    verdict = 'Safe-looking (matches known official domain pattern)';
    riskLevel = 'LOW';
  }

  return {
    valid: true,
    normalizedUrl: normalized,
    host,
    isHttps,
    httpsStatus: isHttps ? 'HTTPS (Encrypted, NOT proof of trust)' : 'HTTP (Unencrypted)',
    verdict,
    riskLevel,
    riskPoints: Math.min(10, Math.round(riskPoints * 10) / 10),
    signals,
    isShortened: SHORTENER_HOSTS.has(host),
    isOfficialMatch: isOfficial,
    warning:
      riskLevel === 'LOW'
        ? 'Even safe-looking links can be risky if sent under urgency. Prefer typing the official website yourself.'
        : 'Do NOT open this link. Navigate to the organisation’s official app or website manually.',
  };
}
