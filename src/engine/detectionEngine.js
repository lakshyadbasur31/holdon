/**
 * HoldOn Live — Weighted Local Scam Detection Engine
 * Pure, deterministic, idempotent conversation analysis.
 * Does NOT persist raw audio or transcripts.
 * Risk score represents estimated conversation risk (0-10), not a validated probability of fraud.
 */

export const TACTICS = {
  authority: {
    id: 'authority',
    label: 'Authority',
    shortLabel: 'Authority',
    description: 'Fake police, CBI, RBI, bank, courier, or government identity claims used to intimidate.',
    maxWeight: 3.0,
  },
  urgency: {
    id: 'urgency',
    label: 'Urgency',
    shortLabel: 'Urgency',
    description: 'Artificial deadlines, arrest threats, or immediate consequences forcing rushed decisions.',
    maxWeight: 2.5,
  },
  secrecy: {
    id: 'secrecy',
    label: 'Secrecy',
    shortLabel: 'Secrecy',
    description: 'Instructions not to tell family, friends, bank staff, or anyone else.',
    maxWeight: 2.0,
  },
  money_data: {
    id: 'money_data',
    label: 'Money / Data',
    shortLabel: 'Money / Data',
    description: 'Requests for OTPs, PINs, Aadhaar/PAN, screen sharing, or money transfers.',
    maxWeight: 3.5,
  },
  isolation: {
    id: 'isolation',
    label: 'Isolation',
    shortLabel: 'Isolation',
    description: 'Preventing independent verification, locking rooms, or forcing continuous call/video presence.',
    maxWeight: 2.5,
  },
};

export const PLAYBOOK_STAGES = [
  {
    id: 'CONTACT',
    order: 1,
    title: 'Contact',
    description: 'Caller claims to represent an authority, agency, bank, or courier.',
    likelyNext: 'May invent a frightening accusation, legal notice, or account issue.',
  },
  {
    id: 'ACCUSATION',
    order: 2,
    title: 'Accusation',
    description: 'Caller invents a crime, parcel seizure, KYC failure, or urgent emergency.',
    likelyNext: 'May pressure you to stay silent, stay on the line, or isolate yourself.',
  },
  {
    id: 'ISOLATION',
    order: 3,
    title: 'Isolation',
    description: 'Caller pressures you to remain secretive and avoid checking with anyone.',
    likelyNext: 'May ask for identity verification, screen sharing, or an OTP.',
  },
  {
    id: 'VERIFICATION',
    order: 4,
    title: 'Verification',
    description: 'Caller asks for OTP, PIN, remote-access app installation, or sensitive IDs.',
    likelyNext: 'May demand an urgent transfer to a "safe" or "verification" account.',
  },
  {
    id: 'PAYMENT',
    order: 5,
    title: 'Payment',
    description: 'Caller demands money, UPI payment, or transfer to a supposed safe custody account.',
    likelyNext: 'May continue demanding additional "clearance" fees if you comply.',
  },
];

/**
 * Weighted detection rules covering Indian & global scam patterns.
 * Each rule fires at most once per conversation evaluation to guarantee idempotency.
 */
const DETECTION_RULES = [
  // AUTHORITY
  {
    id: 'auth_law_enforcement',
    tactic: 'authority',
    stage: 'CONTACT',
    weight: 2.0,
    pattern: /\b(cbi|central bureau|crime branch|cyber\s*(crime|police|cell)|ncb|narcotics|enforcement directorate|\bed\b|police inspector|sub[- ]?inspector|commissioner|superintendent|ips officer|dsp|anti[- ]?terror|customs officer|income tax department)\b/i,
    explanation: 'Caller claims to be a law enforcement, tax, or investigative official.',
  },
  {
    id: 'auth_financial_regulator',
    tactic: 'authority',
    stage: 'CONTACT',
    weight: 1.8,
    pattern: /\b(rbi|reserve bank|sebi|trai|telecom regulatory|department of telecommunications|dot|sbi head office|hdfc security|icici fraud|bank manager|vigilance department|supreme court|high court)\b/i,
    explanation: 'Caller invokes a regulator, court, telecom authority, or bank security unit.',
  },
  {
    id: 'auth_courier_govt',
    tactic: 'authority',
    stage: 'CONTACT',
    weight: 1.4,
    pattern: /\b(fedex|dhl|bluedart|india post|aadhaar department|uidai|passport office|ministry of|government official|official investigation|badge number|case number|fir number)\b/i,
    explanation: 'Caller uses official courier or government credentials to appear legitimate.',
  },

  // ACCUSATION (maps to authority or urgency depending on framing)
  {
    id: 'acc_illegal_parcel_laundering',
    tactic: 'authority',
    stage: 'ACCUSATION',
    weight: 1.5,
    pattern: /\b(money laundering|hawala|illegal parcel|drugs|mdma|passports in your name|fraudulent account|black money|terror funding|aadhaar.{0,25}misused|sim card.{0,25}(blocked|disconnected|fraud)|case registered against you)\b/i,
    explanation: 'Caller accuses you of a serious crime or linked illegal activity.',
  },
  {
    id: 'acc_account_freeze_warrant',
    tactic: 'urgency',
    stage: 'ACCUSATION',
    weight: 1.6,
    hardStopTrigger: true,
    pattern: /\b(arrest warrant|non[- ]?bailable|digital arrest|digital custody|house arrest|warrant issued|bank account.{0,20}(frozen|blocked|suspended|seized)|kyc.{0,15}(expired|blocked|suspended)|electricity.{0,20}disconnect)\b/i,
    explanation: 'Caller threatens an arrest warrant, digital arrest, or immediate service/account freeze.',
  },

  // URGENCY
  {
    id: 'urg_time_pressure',
    tactic: 'urgency',
    stage: 'ACCUSATION',
    weight: 1.6,
    pattern: /\b(immediately|right now|within\s*\d+\s*(minute|minutes|hour|hours)|last warning|final notice|urgent action|no time to waste|before\s*\d+\s*(pm|am)|dispatch(ing)?\s*(a\s*)?team|police are on the way)\b/i,
    explanation: 'Caller creates artificial time pressure to force compliance without thinking.',
  },
  {
    id: 'urg_consequences',
    tactic: 'urgency',
    stage: 'ACCUSATION',
    weight: 1.3,
    pattern: /\b(you will be arrested|go to jail|prison|custody|ruin your career|heavy penalty|legal action today|fail to cooperate|non[- ]?cooperation)\b/i,
    explanation: 'Caller uses fear of arrest, jail, or severe penalties to override judgement.',
  },

  // SECRECY
  {
    id: 'sec_dont_tell_family',
    tactic: 'secrecy',
    stage: 'ISOLATION',
    weight: 1.8,
    pattern: /\b(do not|don't|never)\s*(tell|inform|call|contact|speak to|mention to|discuss with)\s*(anyone|anybody|your family|family|friends|spouse|wife|husband|parents|children|colleagues|bank|local police)\b/i,
    explanation: 'Caller explicitly instructs you to hide the call from family or trusted people.',
  },
  {
    id: 'sec_confidential_protocol',
    tactic: 'secrecy',
    stage: 'ISOLATION',
    weight: 1.4,
    pattern: /\b(national security|strictly confidential|top secret|secrecy act|official secrets|keep this confidential|gag order|under surveillance|do not disclose)\b/i,
    explanation: 'Caller frames secrecy as a legal or national security requirement.',
  },

  // ISOLATION
  {
    id: 'iso_stay_on_call_video',
    tactic: 'isolation',
    stage: 'ISOLATION',
    weight: 1.8,
    pattern: /\b(do not|don't)\s*(hang up|cut the call|disconnect|leave the room|end the call)|stay on (the )?(line|call|video|skype|whatsapp video)|keep your camera on|lock (the|your) (door|room)|go to a (private|quiet|separate) room\b/i,
    explanation: 'Caller tries to keep you continuously connected or physically isolated.',
  },
  {
    id: 'iso_no_verification',
    tactic: 'isolation',
    stage: 'ISOLATION',
    weight: 1.5,
    pattern: /\b(do not|don't) (verify|check|visit the branch|call 100|call anyone)|only talk to me|you are under observation|cannot consult a lawyer\b/i,
    explanation: 'Caller discourages you from verifying the claim independently.',
  },

  // MONEY / DATA
  {
    id: 'md_otp_credentials',
    tactic: 'money_data',
    stage: 'VERIFICATION',
    weight: 2.8,
    hardStopTrigger: true,
    pattern: /\b(otp|one[- ]?time password|cvv|atm pin|upi pin|mpin|netbanking password|bank password|card number|expiry date|share the code|read out the code|verification code)\b/i,
    explanation: 'Caller asks for an OTP, PIN, CVV, or banking credentials—legitimate agencies never do this.',
  },
  {
    id: 'md_screen_share_app',
    tactic: 'money_data',
    stage: 'VERIFICATION',
    weight: 2.6,
    hardStopTrigger: true,
    pattern: /\b(anydesk|teamviewer|quicksupport|rustdesk|screen\s*shar(e|ing)|remote access|install\s*(this|the)\s*app|download\s*(this|the)\s*apk|click\s*(this|the)\s*link|fill\s*(this|the)\s*form)\b/i,
    explanation: 'Caller requests remote access, screen sharing, or unknown app installation.',
  },
  {
    id: 'md_sensitive_id',
    tactic: 'money_data',
    stage: 'VERIFICATION',
    weight: 1.6,
    pattern: /\b(aadhaar number|pan number|bank balance|account statement|how much money|total savings|fixed deposit|mutual fund|debit card)\b/i,
    explanation: 'Caller probes your financial balances or sensitive identity details.',
  },
  {
    id: 'md_safe_account_transfer',
    tactic: 'money_data',
    stage: 'PAYMENT',
    weight: 3.2,
    hardStopTrigger: true,
    pattern: /\b(safe\s*(custody|account|locker)|rbi\s*(verification|custody|escrow|account)|transfer\s*(the\s*)?(money|funds|amount|balance)|deposit\s*(into|to)|upi\s*(id|transfer|payment)|rtgs|neft|imps|security deposit|bail amount|settlement fee|refundable verification)\b/i,
    explanation: 'Caller demands a money transfer or "safe custody/verification" deposit—a classic scam hallmark.',
  },
];

export function getRiskLevel(score) {
  if (score >= 9) return 'CRITICAL';
  if (score >= 7) return 'HIGH';
  if (score >= 4) return 'CAUTION';
  return 'LOW';
}

/**
 * Redacts potential OTPs, Aadhaar numbers, card numbers, and PANs before optional AI upload.
 */
export function sanitizeForAI(text) {
  if (!text) return '';
  return text
    .replace(/\b\d{12,16}\b/g, '[REDACTED_NUMBER]')
    .replace(/\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, '[REDACTED_ID]')
    .replace(/\b[A-Z]{5}\d{4}[A-Z]\b/gi, '[REDACTED_PAN]')
    .replace(/\b\d{4,6}\b/g, '[REDACTED_CODE]');
}

/**
 * Splits raw pasted transcript text into normalized segment objects.
 */
export function splitTextToSegments(rawText) {
  if (!rawText || !rawText.trim()) return [];
  const lines = rawText
    .split(/\n+|(?<=[.!?])\s+/)
    .map((line) => line.trim())
    .filter(Boolean);

  const now = Date.now();
  return lines.map((text, index) => ({
    id: `seg-${index + 1}-${text.slice(0, 12).replace(/\W+/g, '')}`,
    text,
    timestamp: new Date(now + index * 1000).toISOString(),
    source: 'text',
  }));
}

function buildLocalNextMove(detectedTactics, currentStage, riskLevel) {
  if (detectedTactics.money_data.detected) {
    return {
      possible_move:
        'Possible next move: The caller may escalate pressure to complete a payment, share another OTP, or keep you on the line until a transfer finishes.',
      confidence_note: 'Pattern-based possibility (not a certainty).',
      source: 'local',
    };
  }
  if (detectedTactics.isolation.detected || detectedTactics.secrecy.detected) {
    return {
      possible_move:
        'Possible next move: After isolating you from family or verification, the caller may ask you to share an OTP, install a screen-sharing app, or transfer money to a "safe account".',
      confidence_note: 'Pattern-based possibility (not a certainty).',
      source: 'local',
    };
  }
  if (detectedTactics.authority.detected && detectedTactics.urgency.detected) {
    return {
      possible_move:
        'Possible next move: The caller may instruct you not to tell anyone, demand you stay on the call/video, or ask for identity/banking verification details.',
      confidence_note: 'Pattern-based possibility (not a certainty).',
      source: 'local',
    };
  }
  if (detectedTactics.authority.detected || currentStage === 'CONTACT') {
    return {
      possible_move:
        'Possible next move: The caller may invent an urgent accusation (such as a legal notice, parcel seizure, or blocked account) to create panic.',
      confidence_note: 'Pattern-based possibility (not a certainty).',
      source: 'local',
    };
  }
  if (riskLevel === 'LOW') {
    return {
      possible_move:
        'Possible next move: No high-pressure manipulation pattern detected yet. Stay alert for sudden authority claims, deadlines, secrecy demands, or OTP/payment requests.',
      confidence_note: 'Pattern-based possibility (not a certainty).',
      source: 'local',
    };
  }
  return {
    possible_move:
      'Possible next move: The caller may try to increase emotional pressure or shift toward requesting sensitive verification details.',
    confidence_note: 'Pattern-based possibility (not a certainty).',
    source: 'local',
  };
}

/**
 * Deterministic, idempotent conversation analysis.
 * Re-running on identical transcript segments yields the exact same score and evidence.
 *
 * @param {Array<{id?: string, text: string, timestamp?: string}>} segments
 * @param {Object|null} previousResult
 */
export function analyzeConversation(segments = [], previousResult = null) {
  const validSegments = (segments || []).filter((s) => s && typeof s.text === 'string' && s.text.trim().length > 0);

  const detectedTactics = {};
  for (const [key, meta] of Object.entries(TACTICS)) {
    detectedTactics[key] = {
      id: key,
      label: meta.label,
      description: meta.description,
      detected: false,
      score: 0,
      evidence: [],
      explanation: 'No manipulation signals detected for this tactic yet.',
    };
  }

  const stageEvidenceMap = {
    CONTACT: [],
    ACCUSATION: [],
    ISOLATION: [],
    VERIFICATION: [],
    PAYMENT: [],
  };

  const matchedRuleIds = new Set();
  const seenEvidenceKeys = new Set();
  const evidence = [];
  let hasHardStopRule = false;
  let sequenceCounter = 0;

  for (let segIdx = 0; segIdx < validSegments.length; segIdx += 1) {
    const seg = validSegments[segIdx];
    const text = seg.text.trim();
    const normalizedPhrase = text.toLowerCase().replace(/\s+/g, ' ');

    for (const rule of DETECTION_RULES) {
      const match = text.match(rule.pattern);
      if (!match) continue;

      if (rule.hardStopTrigger) {
        hasHardStopRule = true;
      }

      const evidenceKey = `${rule.tactic}::${rule.id}::${normalizedPhrase}`;
      if (!seenEvidenceKeys.has(evidenceKey)) {
        seenEvidenceKeys.add(evidenceKey);
        const alreadyScoredRule = matchedRuleIds.has(rule.id);
        const contribution = alreadyScoredRule ? 0 : rule.weight;

        if (!alreadyScoredRule) {
          matchedRuleIds.add(rule.id);
          const tacticObj = detectedTactics[rule.tactic];
          tacticObj.score = Math.min(TACTICS[rule.tactic].maxWeight, Number((tacticObj.score + rule.weight).toFixed(2)));
        }

        const tacticObj = detectedTactics[rule.tactic];
        tacticObj.detected = true;
        tacticObj.explanation = rule.explanation;

        sequenceCounter += 1;
        const entry = {
          id: `ev-${sequenceCounter}-${rule.id}`,
          sequence: sequenceCounter,
          segmentIndex: segIdx + 1,
          timestamp: seg.timestamp || new Date().toISOString(),
          phrase: text,
          matchedText: match[0],
          tactic: rule.tactic,
          tacticLabel: TACTICS[rule.tactic].label,
          explanation: rule.explanation,
          risk_contribution: contribution,
          stage: rule.stage,
        };

        evidence.push(entry);

        if (!tacticObj.evidence.some((e) => e.phrase === text)) {
          tacticObj.evidence.push({
            phrase: text,
            matchedText: match[0],
            explanation: rule.explanation,
          });
        }

        if (stageEvidenceMap[rule.stage] && !stageEvidenceMap[rule.stage].some((e) => e.phrase === text)) {
          stageEvidenceMap[rule.stage].push({
            phrase: text,
            matchedText: match[0],
            tacticLabel: TACTICS[rule.tactic].label,
          });
        }
      }
    }
  }

  // Sum capped tactic scores
  let rawScore = Object.values(detectedTactics).reduce((sum, item) => sum + item.score, 0);

  // Multi-tactic synergy: scammers combining multiple psychological levers escalate risk
  const activeTacticCount = Object.values(detectedTactics).filter((t) => t.detected).length;
  if (activeTacticCount === 2) rawScore += 0.4;
  else if (activeTacticCount === 3) rawScore += 0.9;
  else if (activeTacticCount >= 4) rawScore += 1.4;

  const risk_score = Math.min(10, Math.round(rawScore * 10) / 10);
  const risk_level = getRiskLevel(risk_score);

  // Playbook stage calculation (handles out-of-order and skipped stages cleanly)
  let highestDetectedIndex = -1;
  PLAYBOOK_STAGES.forEach((stage, idx) => {
    if (stageEvidenceMap[stage.id].length > 0) {
      highestDetectedIndex = idx;
    }
  });

  const current_playbook_stage =
    highestDetectedIndex >= 0 ? PLAYBOOK_STAGES[highestDetectedIndex].id : 'NONE';

  const playbook_stages = PLAYBOOK_STAGES.map((stage, idx) => {
    const stageEv = stageEvidenceMap[stage.id];
    const isDetected = stageEv.length > 0;
    let status = 'upcoming';
    if (idx === highestDetectedIndex) {
      status = 'current';
    } else if (isDetected) {
      status = 'detected';
    } else if (highestDetectedIndex > idx) {
      status = 'skipped';
    }
    return {
      ...stage,
      status,
      detected: isDetected,
      evidence: stageEv,
    };
  });

  const hard_stop =
    risk_score >= 9 ||
    (detectedTactics.money_data.detected &&
      (detectedTactics.authority.detected || detectedTactics.urgency.detected || detectedTactics.isolation.detected)) ||
    (hasHardStopRule && risk_score >= 6.5);

  const prevScore = previousResult?.risk_score ?? 0;
  const score_delta = Number((risk_score - prevScore).toFixed(1));

  let explanation = 'Listening for pressure tactics such as fake authority, urgency, secrecy, isolation, or payment/OTP requests.';
  if (evidence.length > 0) {
    const latest = evidence[evidence.length - 1];
    if (score_delta > 0) {
      explanation = `Risk rose by +${score_delta.toFixed(1)} to ${risk_score.toFixed(1)}/10: ${latest.tacticLabel} signal detected ("${latest.matchedText}").`;
    } else {
      explanation = `Estimated risk ${risk_score.toFixed(1)}/10 (${risk_level}) based on ${activeTacticCount} active manipulation tactic${activeTacticCount === 1 ? '' : 's'}. Latest indicator: ${latest.tacticLabel}.`;
    }
  }

  const next_move = buildLocalNextMove(detectedTactics, current_playbook_stage, risk_level);

  return {
    risk_score,
    risk_level,
    detected_tactics: detectedTactics,
    evidence,
    current_playbook_stage,
    playbook_stages,
    next_move,
    hard_stop,
    explanation,
    score_delta,
    disclaimer: 'Estimated conversation risk indicator — not a scientifically validated probability of fraud.',
  };
}
