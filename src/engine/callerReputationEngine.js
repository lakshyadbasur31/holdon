/**
 * HoldOn Live — Caller Reputation Intelligence Engine (Score A)
 * Strictly independent from Conversation Manipulation Risk Score (Score B).
 *
 * Classifications:
 * 1. Known Contact
 * 2. Unknown Number
 * 3. Potentially Suspicious
 * 4. High-Risk Number
 * 5. Verified Business (ONLY when explicit verification evidence exists)
 *
 * Never assumes unknown numbers are scams. Never invents external reputation results.
 */

export const CALLER_CLASSIFICATIONS = {
  KNOWN_CONTACT: 'Known Contact',
  UNKNOWN_NUMBER: 'Unknown Number',
  POTENTIALLY_SUSPICIOUS: 'Potentially Suspicious',
  HIGH_RISK_NUMBER: 'High-Risk Number',
  VERIFIED_BUSINESS: 'Verified Business',
};

/**
 * Local reference dataset of clearly labeled example/community-reported scam patterns
 * and verified official helpline numbers (e.g., 1930, 112).
 * Never fabricates live API reputation data.
 */
const LOCAL_KNOWN_SCAM_NUMBERS = {
  '+919999001122': {
    label: 'Simulated Digital Arrest Impersonator',
    reports: 14,
    source: 'Local Reference Scam Database (Demo/Known Pattern)',
  },
  '+918888776655': {
    label: 'Reported Fake KYC Caller',
    reports: 9,
    source: 'Local Reference Scam Database',
  },
  '+911409990001': {
    label: 'Reported Unsolicited Telemarketing / Loan Fraud',
    reports: 6,
    source: 'Local Reference Scam Database',
  },
};

const VERIFIED_PUBLIC_HELPLINES = {
  '1930': {
    organization: 'National Cybercrime Helpline (India)',
    verificationEvidence: 'Official Government of India / I4C cybercrime helpline short code.',
  },
  '112': {
    organization: 'Emergency Response Support System (India)',
    verificationEvidence: 'Official national emergency short code.',
  },
  '100': {
    organization: 'Police Emergency Helpline',
    verificationEvidence: 'Official emergency short code.',
  },
};

export function normalizePhoneNumber(raw) {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  const hasPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length <= 5) return digits;
  if (hasPlus) return `+${digits}`;
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return `+${digits}`;
  return `+${digits}`;
}

/**
 * Evaluates a phone number using available evidence only.
 *
 * @param {string} rawNumber
 * @param {object} context
 * @param {Array} context.contacts - Saved contacts [{ name, phone }]
 * @param {Array} context.blocklist - Personal blocklist [{ phone, note }]
 * @param {Array} context.allowlist - Personal allowlist [{ phone, label, verifiedEvidence }]
 * @param {Array} context.userReports - User-submitted suspicious reports [{ phone, reason, timestamp }]
 * @param {Object} context.userCorrections - User overrides keyed by normalizedPhone
 * @param {Object|null} context.externalReputation - Optional legitimate API result if available
 */
export function evaluateCallerReputation(rawNumber, context = {}) {
  const normalized = normalizePhoneNumber(rawNumber);
  const checkedAt = new Date().toISOString();

  if (!normalized) {
    return {
      number: rawNumber || '',
      normalizedNumber: '',
      classification: CALLER_CLASSIFICATIONS.UNKNOWN_NUMBER,
      reputationScore: 50, // Neutral 0-100 scale (100 = trusted, 0 = high risk)
      reputationLevel: 'NEUTRAL',
      confidence: 'No number provided',
      dataAvailability: 'Unavailable (private/withheld or empty number)',
      evidence: ['No caller number was provided or caller ID was withheld.'],
      spoofingNote: 'Caller ID can be spoofed or hidden. Verify the caller independently.',
      checkedAt,
    };
  }

  const {
    contacts = [],
    blocklist = [],
    allowlist = [],
    userReports = [],
    userCorrections = {},
    externalReputation = null,
  } = context;

  const evidence = [];

  // 1. Check user manual correction first (user explicitly corrected classification)
  const correction = userCorrections[normalized];
  if (correction) {
    evidence.push(`User corrected classification to "${correction.classification}" (${correction.note || 'manual override'}).`);
    const score =
      correction.classification === CALLER_CLASSIFICATIONS.KNOWN_CONTACT ||
      correction.classification === CALLER_CLASSIFICATIONS.VERIFIED_BUSINESS
        ? 90
        : correction.classification === CALLER_CLASSIFICATIONS.HIGH_RISK_NUMBER
        ? 10
        : correction.classification === CALLER_CLASSIFICATIONS.POTENTIALLY_SUSPICIOUS
        ? 35
        : 50;
    return {
      number: rawNumber,
      normalizedNumber: normalized,
      classification: correction.classification,
      reputationScore: score,
      reputationLevel: score >= 75 ? 'TRUSTED' : score <= 25 ? 'HIGH_RISK' : score <= 45 ? 'CAUTION' : 'NEUTRAL',
      confidence: 'High (user-verified override)',
      dataAvailability: 'User correction stored locally',
      evidence,
      spoofingNote: 'Caller ID can still be spoofed even when a number looks familiar.',
      checkedAt,
      userCorrected: true,
    };
  }

  // 2. Check personal blocklist
  const blocked = blocklist.find((b) => normalizePhoneNumber(b.phone) === normalized);
  if (blocked) {
    evidence.push(`Matches your personal blocklist${blocked.note ? `: ${blocked.note}` : ''}.`);
    return {
      number: rawNumber,
      normalizedNumber: normalized,
      classification: CALLER_CLASSIFICATIONS.HIGH_RISK_NUMBER,
      reputationScore: 10,
      reputationLevel: 'HIGH_RISK',
      confidence: 'High (personal blocklist)',
      dataAvailability: 'Local personal blocklist match',
      evidence,
      spoofingNote: 'Number is on your personal blocklist.',
      checkedAt,
    };
  }

  // 3. Check official verified short codes (only with explicit verification evidence)
  const officialHelpline = VERIFIED_PUBLIC_HELPLINES[normalized];
  if (officialHelpline) {
    evidence.push(`${officialHelpline.organization}: ${officialHelpline.verificationEvidence}`);
    return {
      number: rawNumber,
      normalizedNumber: normalized,
      classification: CALLER_CLASSIFICATIONS.VERIFIED_BUSINESS,
      reputationScore: 95,
      reputationLevel: 'TRUSTED',
      confidence: 'High (official short-code evidence)',
      dataAvailability: 'Local official helpline registry',
      evidence,
      spoofingNote: 'Short codes are typically reliable when you dial them directly; be cautious of spoofed incoming calls.',
      checkedAt,
    };
  }

  // 4. Check personal allowlist (with optional verified business evidence)
  const allowed = allowlist.find((a) => normalizePhoneNumber(a.phone) === normalized);
  if (allowed) {
    evidence.push(`Matches your personal allowlist (${allowed.label || 'Trusted'}).`);
    const isVerifiedBiz = Boolean(allowed.verifiedEvidence);
    if (isVerifiedBiz) {
      evidence.push(`Verification evidence: ${allowed.verifiedEvidence}`);
    }
    return {
      number: rawNumber,
      normalizedNumber: normalized,
      classification: isVerifiedBiz
        ? CALLER_CLASSIFICATIONS.VERIFIED_BUSINESS
        : CALLER_CLASSIFICATIONS.KNOWN_CONTACT,
      reputationScore: 90,
      reputationLevel: 'TRUSTED',
      confidence: 'High (user allowlist)',
      dataAvailability: 'Local allowlist match',
      evidence,
      spoofingNote: 'Even trusted numbers can be spoofed; if a call feels urgent or unusual, call back directly.',
      checkedAt,
    };
  }

  // 5. Check saved contacts
  const contactMatch = contacts.find((c) => normalizePhoneNumber(c.phone) === normalized);
  if (contactMatch) {
    evidence.push(`Saved in contacts as "${contactMatch.name}"${contactMatch.relation ? ` (${contactMatch.relation})` : ''}.`);
    return {
      number: rawNumber,
      normalizedNumber: normalized,
      classification: CALLER_CLASSIFICATIONS.KNOWN_CONTACT,
      reputationScore: 85,
      reputationLevel: 'TRUSTED',
      confidence: 'High (saved contact)',
      dataAvailability: 'Device/local contacts match',
      evidence,
      spoofingNote: 'Saved contact match found. Still verify unusual money or OTP requests via callback.',
      checkedAt,
    };
  }

  // 6. Check local known scam database & local user reports
  const localDbMatch = LOCAL_KNOWN_SCAM_NUMBERS[normalized];
  const matchingReports = userReports.filter((r) => normalizePhoneNumber(r.phone) === normalized);

  if (localDbMatch) {
    evidence.push(`${localDbMatch.source}: ${localDbMatch.label} (${localDbMatch.reports} local references).`);
  }
  if (matchingReports.length > 0) {
    evidence.push(`${matchingReports.length} local user report(s) flagged this number as suspicious.`);
  }
  if (externalReputation?.available && externalReputation.summary) {
    evidence.push(`External reputation service: ${externalReputation.summary}`);
  }

  const totalRiskSignals =
    (localDbMatch ? 2 : 0) +
    (matchingReports.length >= 2 ? 2 : matchingReports.length) +
    (externalReputation?.riskLevel === 'HIGH' ? 2 : externalReputation?.riskLevel === 'MEDIUM' ? 1 : 0);

  if (totalRiskSignals >= 2) {
    return {
      number: rawNumber,
      normalizedNumber: normalized,
      classification: CALLER_CLASSIFICATIONS.HIGH_RISK_NUMBER,
      reputationScore: 15,
      reputationLevel: 'HIGH_RISK',
      confidence: localDbMatch ? 'Medium-High (local database + reports)' : 'Medium (multiple reports)',
      dataAvailability: externalReputation?.available ? 'Local DB + User reports + External API' : 'Local DB / User reports',
      evidence,
      spoofingNote: 'Do not answer or share details. You can block this number or report it.',
      checkedAt,
    };
  }

  if (totalRiskSignals === 1) {
    return {
      number: rawNumber,
      normalizedNumber: normalized,
      classification: CALLER_CLASSIFICATIONS.POTENTIALLY_SUSPICIOUS,
      reputationScore: 35,
      reputationLevel: 'CAUTION',
      confidence: 'Limited (single local report or caution signal)',
      dataAvailability: 'Local report match; no external carrier verification',
      evidence,
      spoofingNote: 'Treat cautiously. Legitimate callers will not object if you verify independently.',
      checkedAt,
    };
  }

  // 7. Unknown number — MUST NOT automatically classify as scam
  evidence.push('Not found in saved contacts, personal blocklist, or local scam-number database.');
  if (!externalReputation?.available) {
    evidence.push('External reputation lookup unavailable offline; classified honestly as Unknown Number.');
  }

  return {
    number: rawNumber,
    normalizedNumber: normalized,
    classification: CALLER_CLASSIFICATIONS.UNKNOWN_NUMBER,
    reputationScore: 50,
    reputationLevel: 'NEUTRAL',
    confidence: 'Limited (not in local lists)',
    dataAvailability: externalReputation?.available ? 'External API checked (no adverse match)' : 'Offline local check only',
    evidence,
    spoofingNote: 'Unknown does NOT automatically mean scam. However, caller ID can be spoofed—monitor what is said if you answer.',
    checkedAt,
  };
}
