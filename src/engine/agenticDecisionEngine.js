/**
 * HoldOn Live — Agentic Safety Decision Engine & Session State Machine
 *
 * State Machine:
 * IDLE -> INCOMING_CALL -> NUMBER_CHECK -> CALL_ACTIVE -> MONITORING -> RISK_WARNING -> TAKEOVER -> SESSION_SUMMARY
 *
 * Strictly advisory and protective: recommends and guides user actions,
 * never independently transfers money or executes irreversible financial actions.
 */

import { CALLER_CLASSIFICATIONS } from './callerReputationEngine.js';

export const SESSION_STATES = {
  IDLE: 'IDLE',
  INCOMING_CALL: 'INCOMING_CALL',
  NUMBER_CHECK: 'NUMBER_CHECK',
  CALL_ACTIVE: 'CALL_ACTIVE',
  MONITORING: 'MONITORING',
  RISK_WARNING: 'RISK_WARNING',
  TAKEOVER: 'TAKEOVER',
  SESSION_SUMMARY: 'SESSION_SUMMARY',
};

export const INTERVENTION_LEVELS = {
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
  CRITICAL: 'CRITICAL',
};

/**
 * Evaluates combined caller reputation + conversation manipulation signals
 * and decides the appropriate agentic safety intervention.
 */
export function decideAgenticIntervention({
  callerReputation = null,
  conversationAnalysis = null,
  preferences = {},
}) {
  const convScore = conversationAnalysis?.risk_score ?? 0;
  const hardStop = Boolean(conversationAnalysis?.hard_stop);
  const tactics = conversationAnalysis?.detected_tactics || {};
  const activeTactics = Object.values(tactics)
    .filter((t) => t.detected)
    .map((t) => t.label);

  const callerClass = callerReputation?.classification || CALLER_CLASSIFICATIONS.UNKNOWN_NUMBER;
  const isHighRiskCaller = callerClass === CALLER_CLASSIFICATIONS.HIGH_RISK_NUMBER;
  const isSuspiciousCaller = callerClass === CALLER_CLASSIFICATIONS.POTENTIALLY_SUSPICIOUS;

  // Hard-stop triggers -> CRITICAL
  if (hardStop || convScore >= 8.5 || (isHighRiskCaller && convScore >= 5.5)) {
    return {
      level: INTERVENTION_LEVELS.CRITICAL,
      shouldTriggerTakeover: preferences.autoTakeover !== false,
      headline: 'CRITICAL RISK — HANG UP NOW',
      guidance:
        'A hard-stop scam signal or critical manipulation pressure was detected. End the call and verify independently.',
      recommendedActions: [
        'End the call immediately without arguing.',
        'Do not share OTPs, PINs, passwords, or screen access.',
        'Do not transfer money to any "safe" or "verification" account.',
        'If money was lost or credentials shared, call 1930 or your bank immediately.',
      ],
      reasoning: [
        hardStop ? 'Hard-stop demand detected (OTP/PIN/screen-share/transfer/digital arrest).' : null,
        convScore >= 7 ? `Conversation risk reached ${convScore.toFixed(1)}/10.` : null,
        isHighRiskCaller ? `Caller classified as ${callerClass}.` : null,
      ].filter(Boolean),
    };
  }

  // HIGH intervention
  if (convScore >= 6.5 || (isHighRiskCaller && convScore >= 3.0) || (isSuspiciousCaller && convScore >= 5.0)) {
    return {
      level: INTERVENTION_LEVELS.HIGH,
      shouldTriggerTakeover: convScore >= 7 && preferences.autoTakeover !== false,
      headline: 'HIGH RISK — Recommend Ending Call',
      guidance:
        'Strong manipulation tactics detected. End this call and verify independently using an official number.',
      recommendedActions: [
        'End the call politely or say: "I will verify this independently."',
        'Do not call back the number that rang you.',
        'Check with a Trusted Circle family member.',
      ],
      reasoning: [
        `Conversation risk is ${convScore.toFixed(1)}/10.`,
        activeTactics.length ? `Active tactics: ${activeTactics.join(', ')}.` : null,
        isHighRiskCaller || isSuspiciousCaller ? `Caller reputation: ${callerClass}.` : null,
      ].filter(Boolean),
    };
  }

  // MEDIUM intervention
  if (convScore >= 3.5 || isHighRiskCaller || isSuspiciousCaller) {
    return {
      level: INTERVENTION_LEVELS.MEDIUM,
      shouldTriggerTakeover: false,
      headline: 'MEDIUM CAUTION — Verify Independently',
      guidance:
        'Some pressure cues or caller warning signs are present. Keep your guard up and verify independently.',
      recommendedActions: [
        'Do not confirm personal details or account numbers yet.',
        'Ask for a reference number, then hang up and call the official helpline yourself.',
      ],
      reasoning: [
        convScore > 0 ? `Conversation risk: ${convScore.toFixed(1)}/10.` : null,
        isHighRiskCaller || isSuspiciousCaller ? `Caller reputation: ${callerClass}.` : null,
      ].filter(Boolean),
    };
  }

  // LOW intervention
  return {
    level: INTERVENTION_LEVELS.LOW,
    shouldTriggerTakeover: false,
    headline: 'LOW RISK — Continue Cautiously',
    guidance:
      'No strong manipulation patterns detected so far. Keep monitoring if the caller asks for secrecy, urgency, OTPs, or money.',
    recommendedActions: [
      'Stay alert if the topic shifts to OTPs, remote apps, or urgent payments.',
    ],
    reasoning: [
      `Caller reputation: ${callerClass}.`,
      `Conversation risk: ${convScore.toFixed(1)}/10.`,
    ],
  };
}
