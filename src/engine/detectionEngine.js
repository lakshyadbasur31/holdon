/**
 * HoldOn Live — Multilingual Explainable Conversation Risk & Pressure Engine (Score B)
 * Supports English, Hindi, Hinglish, and Kannada (both Romanized & Unicode).
 *
 * Key guarantees:
 * - Score B (0-10) is strictly independent of Caller Reputation Score (Score A).
 * - Deterministic & idempotent: duplicate transcript segments do not inflate score.
 * - Context-aware negation & educational-context guards prevent false positives.
 * - 7 phrase-highlighting indicators: authority, urgency, secrecy, money, personal_data, isolation, threats.
 * - Psychological Pressure Meter (0-10) without claiming voice-based emotion inference.
 */

export const TACTICS = {
  authority: {
    id: 'authority',
    label: 'Authority',
    shortLabel: 'Authority',
    description: 'Fake police, CBI, RBI, bank, courier, or government identity claims.',
    maxWeight: 2.5,
  },
  urgency: {
    id: 'urgency',
    label: 'Urgency',
    shortLabel: 'Urgency',
    description: 'Artificial deadlines, countdowns, or rushed decisions.',
    maxWeight: 2.0,
  },
  threats: {
    id: 'threats',
    label: 'Threats',
    shortLabel: 'Threats',
    description: 'Arrest warrants, digital arrest, legal penalties, or service disconnection.',
    maxWeight: 2.2,
  },
  secrecy: {
    id: 'secrecy',
    label: 'Secrecy',
    shortLabel: 'Secrecy',
    description: 'Instructions not to tell family, friends, bank staff, or anyone else.',
    maxWeight: 1.8,
  },
  isolation: {
    id: 'isolation',
    label: 'Isolation',
    shortLabel: 'Isolation',
    description: 'Preventing independent verification or forcing continuous call/video presence.',
    maxWeight: 2.0,
  },
  personal_data: {
    id: 'personal_data',
    label: 'Personal data',
    shortLabel: 'Personal data',
    description: 'Requests for OTP, PIN, password, Aadhaar/PAN, or remote screen-sharing apps.',
    maxWeight: 3.2,
  },
  money: {
    id: 'money',
    label: 'Money',
    shortLabel: 'Money',
    description: 'Demands for UPI transfers, safe-account deposits, bail fees, or investments.',
    maxWeight: 3.5,
  },
};

export const PLAYBOOK_STAGES = [
  {
    id: 'CONTACT',
    order: 1,
    title: 'Contact',
    description: 'Caller claims to represent an authority, agency, bank, courier, or relative.',
    likelyNext: 'May invent an accusation, account issue, or urgent family crisis.',
  },
  {
    id: 'ACCUSATION',
    order: 2,
    title: 'Accusation',
    description: 'Caller invents a crime, parcel seizure, KYC failure, or urgent emergency.',
    likelyNext: 'May demand secrecy, isolation, or threaten immediate consequences.',
  },
  {
    id: 'ISOLATION',
    order: 3,
    title: 'Isolation',
    description: 'Caller pressures you to stay silent, lock a room, or avoid verifying with anyone.',
    likelyNext: 'May ask for OTP, screen sharing, remote apps, or sensitive IDs.',
  },
  {
    id: 'VERIFICATION',
    order: 4,
    title: 'Verification',
    description: 'Caller asks for OTP, PIN, remote-access app installation, or personal credentials.',
    likelyNext: 'May demand an urgent transfer to a "safe" or "verification" account.',
  },
  {
    id: 'PAYMENT',
    order: 5,
    title: 'Payment',
    description: 'Caller demands money, UPI transfer, or deposit to a supposed safe custody account.',
    likelyNext: 'May keep inventing extra "clearance" or "tax" fees if you pay.',
  },
];

/**
 * Guards against false positives where sensitive words appear in safe/protective speech.
 */
const SAFE_CONTEXT_GUARD =
  /\b(never share|do not share|don't share|won't share|not sharing|banks never ask|never ask for|do not give|don't give|warned us|received my own|for my own login|i will verify|end this call)\b/i;

/**
 * Weighted multilingual detection rules (English, Hindi, Hinglish, Kannada).
 */
const DETECTION_RULES = [
  // AUTHORITY
  {
    id: 'auth_law_enforcement',
    tactic: 'authority',
    stage: 'CONTACT',
    weight: 2.0,
    pattern: /\b(cbi|central bureau|crime branch|cyber\s*(crime|police|cell)|ncb|narcotics|enforcement directorate|\bed\b|police inspector|sub[- ]?inspector|commissioner|superintendent|ips officer|dsp|customs officer|income tax department|police station se bol rahe|cyber cell se|thana se|ಪೊಲೀಸ್|ಸಿಬಿಐ|ಸೈಬರ್ ಕ್ರೈಮ್)\b/i,
    explanation: 'Caller claims to be a law enforcement, tax, or investigative official.',
    goal: 'Build fear and instant obedience using official authority.',
    action: 'Hang up and verify via 112 or your nearest police station.',
  },
  {
    id: 'auth_financial_regulator',
    tactic: 'authority',
    stage: 'CONTACT',
    weight: 1.8,
    pattern: /\b(rbi|reserve bank|sebi|trai|telecom regulatory|department of telecommunications|sbi head office|hdfc security|icici fraud|bank manager|vigilance department|supreme court|high court|bank se bol raha|rbi se|ಬ್ಯಾಂಕ್ ನಿಂದ|ಆರ್‌ಬಿಐ)\b/i,
    explanation: 'Caller claims to represent a bank, court, or telecom/financial regulator.',
    goal: 'Convince you that official compliance requires immediate cooperation.',
    action: 'End the call and dial the official helpline on the back of your card.',
  },
  {
    id: 'auth_courier_job_family',
    tactic: 'authority',
    stage: 'CONTACT',
    weight: 1.4,
    pattern: /\b(fedex|dhl|bluedart|india post|uidai|passport office|hr department|recruiter|official investigation|badge number|case number|fir number|aapka beta|bhai hospital|courier se)\b/i,
    explanation: 'Caller claims an official courier, HR recruiter, or urgent family identity.',
    goal: 'Create an immediate plausible pretext before escalating pressure.',
    action: 'Verify independently using official websites or a saved family number.',
  },

  // ACCUSATION / THREATS
  {
    id: 'acc_illegal_parcel_kyc',
    tactic: 'threats',
    stage: 'ACCUSATION',
    weight: 1.6,
    pattern: /\b(money laundering|hawala|illegal parcel|drugs|mdma|passports in your name|fraudulent account|aadhaar.{0,25}misused|sim card.{0,25}(blocked|disconnected|fraud)|case registered against you|kyc.{0,15}(expired|blocked|suspended)|account block ho jayega|aapka account band|nimma account block|account block agutte|ನಿಮ್ಮ ಖಾತೆ ಬ್ಲಾಕ್)\b/i,
    explanation: 'Caller invents a criminal allegation, seized parcel, or sudden account/KYC block.',
    goal: 'Trigger panic so you accept their instructions without checking.',
    action: 'Do not panic; check your official bank app or visit your branch directly.',
  },
  {
    id: 'threat_digital_arrest_warrant',
    tactic: 'threats',
    stage: 'ACCUSATION',
    weight: 1.9,
    hardStopTrigger: true,
    pattern: /\b(arrest warrant|non[- ]?bailable|digital arrest|digital custody|house arrest|warrant issued|you will be arrested|go to jail|prison|custody|police are on the way|dispatch(ing)?\s*(a\s*)?team|giraftar|jail jana padega|ಅರೆಸ್ಟ್|ಜೈಲು)\b/i,
    explanation: 'Caller threatens an arrest warrant, "digital arrest", or police dispatch.',
    goal: 'Intimidate you into staying compliant on the call.',
    action: '"Digital arrest" does not exist in Indian law. Hang up immediately.',
  },

  // URGENCY
  {
    id: 'urg_time_pressure',
    tactic: 'urgency',
    stage: 'ACCUSATION',
    weight: 1.6,
    pattern: /\b(immediately|right now|within\s*\d+\s*(minute|minutes|hour|hours)|last warning|final notice|urgent action|no time to waste|before\s*\d+\s*(pm|am)|abhi ke abhi|turant|jaldi karo|tಕ್ಷಣ|ಈಗಲೇ|bega)\b/i,
    explanation: 'Caller pushes an urgent deadline to stop you from thinking or verifying.',
    goal: 'Force a rushed decision before you consult anyone.',
    action: 'Slow down. Real authorities and banks never demand instant decisions over the phone.',
  },

  // SECRECY
  {
    id: 'sec_dont_tell_family',
    tactic: 'secrecy',
    stage: 'ISOLATION',
    weight: 1.8,
    pattern: /\b(do not|don't|never)\s*(tell|inform|call|contact|speak to|mention to|discuss with)\s*(anyone|anybody|your family|family|friends|spouse|wife|husband|parents|children|colleagues|bank|local police)|\b(kisi ko mat batana|ghar walon ko mat|kisi se baat mat|yaarigu helbedi|idu confidential|yaruigu helabedi|ಯಾರಿಗೂ ಹೇಳಬೇಡಿ)\b/i,
    explanation: 'Caller tells you to keep the call secret from family or friends.',
    goal: 'Cut off trusted people who would immediately spot the scam.',
    action: 'Break secrecy immediately—tell a family member or trusted friend.',
  },
  {
    id: 'sec_confidential_protocol',
    tactic: 'secrecy',
    stage: 'ISOLATION',
    weight: 1.4,
    pattern: /\b(national security|strictly confidential|top secret|secrecy act|official secrets|keep this confidential|gag order|under surveillance|do not disclose)\b/i,
    explanation: 'Caller claims secrecy is legally required for "national security" or an investigation.',
    goal: 'Make you feel guilty or afraid of asking anyone for help.',
    action: 'No legitimate inquiry forbids speaking to family or a lawyer.',
  },

  // ISOLATION
  {
    id: 'iso_stay_on_call_video',
    tactic: 'isolation',
    stage: 'ISOLATION',
    weight: 1.8,
    pattern: /\b(do not|don't)\s*(hang up|cut the call|disconnect|leave the room|end the call)|stay on (the )?(line|call|video|skype|whatsapp video)|keep your camera on|lock (the|your) (door|room)|go to a (private|quiet|separate) room|phone mat kaatna|call mat kato|camera on rakho|call cut madbedi|ಕರೆ ಕಟ್ ಮಾಡಬೇಡಿ\b/i,
    explanation: 'Caller demands you stay on the call/video or physically isolate yourself.',
    goal: 'Prevent you from hanging up or independently verifying.',
    action: 'End the call right away. You are in control of your phone.',
  },
  {
    id: 'iso_no_verification_ai_voice',
    tactic: 'isolation',
    stage: 'ISOLATION',
    weight: 1.5,
    pattern: /\b(do not|don't) (verify|check|visit the branch|call 100|call anyone)|only talk to me|cannot consult a lawyer|cannot turn on video|voice sounds? (robotic|strange|glitchy|cloned)|refused? codeword\b/i,
    explanation: 'Caller blocks verification or shows signs consistent with impersonation/voice-cloning excuses.',
    goal: 'Prevent independent callback verification or codeword checking.',
    action: 'Hang up and call the saved number independently.',
  },

  // PERSONAL DATA (OTP, PIN, Remote Access)
  {
    id: 'pd_otp_credentials',
    tactic: 'personal_data',
    stage: 'VERIFICATION',
    weight: 2.9,
    hardStopTrigger: true,
    respectSafeGuard: true,
    pattern: /\b(share|tell|read|give|send|enter|batao|bataiye|heli|helri|ಕೊಡಿ|ಹೇಳಿ).{0,25}(otp|one[- ]?time password|cvv|pin|mpin|password|verification code)|\b(otp|cvv|atm pin|upi pin|netbanking password)\s*(batao|bataiye|heli|share|send|read out|kodi)|\b(abhi otp bataiye|otp heli)\b/i,
    explanation: 'Caller asks you to disclose an OTP, PIN, CVV, or password.',
    goal: 'Authorise fraudulent transactions or steal account access.',
    action: 'NEVER share an OTP or PIN. Hang up immediately.',
  },
  {
    id: 'pd_otp_general_pressure',
    tactic: 'personal_data',
    stage: 'VERIFICATION',
    weight: 2.2,
    hardStopTrigger: true,
    respectSafeGuard: true,
    pattern: /\b(one[- ]?time password|read out the code|share the code|6[- ]?digit code|4[- ]?digit pin)\b/i,
    explanation: 'Caller asks for a verification code or PIN.',
    goal: 'Bypass two-factor authentication on your bank or UPI account.',
    action: 'Hang up—OTPs approve debits, never cancel them.',
  },
  {
    id: 'pd_screen_share_app',
    tactic: 'personal_data',
    stage: 'VERIFICATION',
    weight: 2.8,
    hardStopTrigger: true,
    pattern: /\b(anydesk|teamviewer|quicksupport|rustdesk|screen\s*shar(e|ing)|remote access|install\s*(this|the)\s*app|download\s*(this|the)\s*apk|click\s*(this|the)\s*link|screen share karo|app download karo)\b/i,
    explanation: 'Caller asks for remote-access software, APK installation, or screen sharing.',
    goal: 'Watch your screen, intercept OTPs, and control your banking apps.',
    action: 'Never install screen-sharing apps for a caller. Disconnect now.',
  },
  {
    id: 'pd_sensitive_id',
    tactic: 'personal_data',
    stage: 'VERIFICATION',
    weight: 1.5,
    pattern: /\b(aadhaar number|pan number|bank balance|account statement|how much money|total savings|fixed deposit|debit card number)\b/i,
    explanation: 'Caller probes sensitive identity numbers or account balances.',
    goal: 'Size up your savings before demanding a transfer.',
    action: 'Do not disclose balances or identity numbers on incoming calls.',
  },

  // MONEY
  {
    id: 'money_safe_account_transfer',
    tactic: 'money',
    stage: 'PAYMENT',
    weight: 3.3,
    hardStopTrigger: true,
    respectSafeGuard: true,
    pattern: /\b(safe\s*(custody|account|locker)|rbi\s*(verification|custody|escrow|account)|transfer\s*(the\s*)?(money|funds|amount|balance)|deposit\s*(into|to)|upi\s*(id|transfer|payment)|rtgs|neft|imps|security deposit|bail amount|settlement fee|refundable verification|paise bhejo|transfer karo|ಹಣ ಕಳುಹಿಸಿ|ದುಡ್ಡು ಹಾಕಿ)\b/i,
    explanation: 'Caller demands money transfer, UPI payment, or a "safe custody/verification" deposit.',
    goal: 'Steal funds directly into mule or scammer-controlled accounts.',
    action: 'There is NO "safe custody" account. Hang up and never transfer under pressure.',
  },
  {
    id: 'money_job_investment_fee',
    tactic: 'money',
    stage: 'PAYMENT',
    weight: 2.6,
    pattern: /\b(registration fee|unlock.{0,15}salary|prepaid task|guaranteed returns|double your money|vip trading group|withdrawal tax|pay.{0,15}to withdraw)\b/i,
    explanation: 'Caller asks for upfront fees, task deposits, or promises guaranteed investment returns.',
    goal: 'Extract recurring deposits by holding fake earnings hostage.',
    action: 'Legitimate employers and SEBI-registered firms never ask for fees to release payouts.',
  },
];

export function getRiskLevel(score) {
  if (score >= 9) return 'CRITICAL';
  if (score >= 7) return 'HIGH';
  if (score >= 4) return 'CAUTION';
  return 'LOW';
}

export function sanitizeForAI(text) {
  if (!text) return '';
  return text
    .replace(/\b\d{12,16}\b/g, '[REDACTED_NUMBER]')
    .replace(/\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, '[REDACTED_ID]')
    .replace(/\b[A-Z]{5}\d{4}[A-Z]\b/gi, '[REDACTED_PAN]')
    .replace(/\b\d{4,6}\b/g, '[REDACTED_CODE]');
}

export function splitTextToSegments(rawText) {
  if (!rawText || !rawText.trim()) return [];
  const lines = rawText
    .split(/\n+|(?<=[.!?।])\s+/)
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
  if (detectedTactics.money.detected) {
    return {
      possible_move:
        'Possible next move: The caller may pressure you to complete a transfer immediately or demand extra "clearance" fees.',
      confidence_note: 'Pattern-based possibility (not a guaranteed event).',
      source: 'local',
    };
  }
  if (detectedTactics.personal_data.detected) {
    return {
      possible_move:
        'Possible next move: After requesting OTP or screen sharing, the caller may demand an urgent transfer to a "safe account".',
      confidence_note: 'Pattern-based possibility (not a guaranteed event).',
      source: 'local',
    };
  }
  if (detectedTactics.isolation.detected || detectedTactics.secrecy.detected) {
    return {
      possible_move:
        'Possible next move: After isolating you, the caller may request an OTP, card info, remote-access app, or urgent money transfer.',
      confidence_note: 'Pattern-based possibility (not a guaranteed event).',
      source: 'local',
    };
  }
  if (detectedTactics.authority.detected || detectedTactics.threats.detected || currentStage === 'CONTACT') {
    return {
      possible_move:
        'Possible next move: The caller may threaten arrest, demand secrecy, or pressure you to stay on the line.',
      confidence_note: 'Pattern-based possibility (not a guaranteed event).',
      source: 'local',
    };
  }
  if (riskLevel === 'LOW') {
    return {
      possible_move:
        'Possible next move: No high-pressure manipulation pattern detected yet. Watch out for sudden authority claims, deadlines, secrecy, or OTP/payment requests.',
      confidence_note: 'Pattern-based possibility (not a guaranteed event).',
      source: 'local',
    };
  }
  return {
    possible_move:
      'Possible next move: The caller may escalate urgency or request sensitive verification details.',
    confidence_note: 'Pattern-based possibility (not a guaranteed event).',
    source: 'local',
  };
}

/**
 * Computes psychological pressure indicators (0-10) purely from observed linguistic pressure patterns.
 * Never claims to infer emotions or mental state from voice tone.
 */
function computePressureIndicators(segments, detectedTactics, evidence) {
  const repeatedUrgency = evidence.filter((e) => e.tactic === 'urgency').length;
  const repeatedThreats = evidence.filter((e) => e.tactic === 'threats').length;
  const secrecyCount = evidence.filter((e) => e.tactic === 'secrecy').length;
  const isolationCount = evidence.filter((e) => e.tactic === 'isolation').length;
  const financialEscalation = evidence.filter((e) => e.tactic === 'money' || e.tactic === 'personal_data').length;

  const pressureDrivers = [];
  if (repeatedUrgency > 0) pressureDrivers.push('Repeated urgency / artificial deadlines');
  if (repeatedThreats > 0) pressureDrivers.push('Threats or intimidation');
  if (secrecyCount > 0) pressureDrivers.push('Requests for secrecy');
  if (isolationCount > 0) pressureDrivers.push('Attempts to isolate from verification');
  if (financialEscalation > 0) pressureDrivers.push('Escalating financial or credential demands');

  const rawPressure =
    (detectedTactics.urgency.detected ? 2.2 : 0) +
    (detectedTactics.threats.detected ? 2.2 : 0) +
    (detectedTactics.secrecy.detected ? 1.8 : 0) +
    (detectedTactics.isolation.detected ? 2.0 : 0) +
    (detectedTactics.money.detected || detectedTactics.personal_data.detected ? 2.4 : 0) +
    Math.min(1.0, Math.max(0, segments.length > 6 ? 0.4 : 0));

  const pressureScore = Math.min(10, Math.round(rawPressure * 10) / 10);

  return {
    pressureScore,
    pressureDrivers,
    pressureExplanation:
      pressureDrivers.length > 0
        ? `Pressure indicators observed: ${pressureDrivers.join('; ')}.`
        : 'No psychological pressure indicators observed yet.',
    disclaimer: 'Based only on spoken/written pressure patterns; does not infer emotion from voice.',
  };
}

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
      explanation: 'No manipulation signals detected for this indicator yet.',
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
    const isSafeGuarded = SAFE_CONTEXT_GUARD.test(text);

    for (const rule of DETECTION_RULES) {
      if (rule.respectSafeGuard && isSafeGuarded) continue;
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
          callerGoal: rule.goal,
          recommendedAction: rule.action,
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

  let rawScore = Object.values(detectedTactics).reduce((sum, item) => sum + item.score, 0);

  const activeTacticCount = Object.values(detectedTactics).filter((t) => t.detected).length;
  if (activeTacticCount === 2) rawScore += 0.3;
  else if (activeTacticCount === 3) rawScore += 0.7;
  else if (activeTacticCount >= 4) rawScore += 1.1;

  const risk_score = Math.min(10, Math.round(rawScore * 10) / 10);
  const risk_level = getRiskLevel(risk_score);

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
    if (idx === highestDetectedIndex) status = 'current';
    else if (isDetected) status = 'detected';
    else if (highestDetectedIndex > idx) status = 'skipped';
    return {
      ...stage,
      status,
      detected: isDetected,
      evidence: stageEv,
    };
  });

  const hard_stop =
    risk_score >= 9 ||
    ((detectedTactics.personal_data.detected || detectedTactics.money.detected) &&
      (detectedTactics.authority.detected ||
        detectedTactics.urgency.detected ||
        detectedTactics.threats.detected ||
        detectedTactics.isolation.detected)) ||
    (hasHardStopRule && risk_score >= 6.5);

  const prevScore = previousResult?.risk_score ?? 0;
  const score_delta = Number((risk_score - prevScore).toFixed(1));

  let explanation =
    'Listening for pressure patterns such as authority claims, threats, urgency, secrecy, isolation, or OTP/money requests.';
  if (evidence.length > 0) {
    const latest = evidence[evidence.length - 1];
    if (score_delta > 0) {
      explanation = `Score rose by +${score_delta.toFixed(1)} to ${risk_score.toFixed(1)}/10: ${latest.tacticLabel} detected ("${latest.matchedText}").`;
    } else {
      explanation = `Estimated risk ${risk_score.toFixed(1)}/10 (${risk_level}) across ${activeTacticCount} signal${activeTacticCount === 1 ? '' : 's'}. Latest: ${latest.tacticLabel}.`;
    }
  }

  const next_move = buildLocalNextMove(detectedTactics, current_playbook_stage, risk_level);
  const pressure = computePressureIndicators(validSegments, detectedTactics, evidence);

  return {
    risk_score,
    previous_score: prevScore,
    risk_level,
    detected_tactics: detectedTactics,
    evidence,
    current_playbook_stage,
    playbook_stages,
    next_move,
    pressure,
    hard_stop,
    explanation,
    score_delta,
    disclaimer: 'Estimated conversation risk indicator — not a mathematically validated probability of fraud.',
  };
}
