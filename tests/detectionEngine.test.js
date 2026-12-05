import assert from 'node:assert/strict';
import {
  analyzeConversation,
  getRiskLevel,
  sanitizeForAI,
  splitTextToSegments,
} from '../src/engine/detectionEngine.js';
import {
  CALLER_CLASSIFICATIONS,
  evaluateCallerReputation,
} from '../src/engine/callerReputationEngine.js';
import {
  decideAgenticIntervention,
  INTERVENTION_LEVELS,
} from '../src/engine/agenticDecisionEngine.js';
import { analyzeMessage } from '../src/engine/messageShieldEngine.js';
import { analyzeUrl } from '../src/engine/linkScannerEngine.js';
import { DEMO_CALL_UTTERANCES } from '../src/data/demoScenarios.js';

// 1. Empty conversation returns LOW 0
const emptyRes = analyzeConversation([]);
assert.equal(emptyRes.risk_score, 0);
assert.equal(emptyRes.risk_level, 'LOW');
assert.equal(emptyRes.hard_stop, false);
assert.equal(emptyRes.current_playbook_stage, 'NONE');

// 2. Idempotency: duplicate transcript events do NOT inflate score
const repeatedSegments = [
  { id: '1', text: 'I am calling from CBI regarding an arrest warrant.' },
  { id: '2', text: 'I am calling from CBI regarding an arrest warrant.' },
  { id: '3', text: 'I am calling from CBI regarding an arrest warrant.' },
];
const once = analyzeConversation([repeatedSegments[0]]);
const thrice = analyzeConversation(repeatedSegments);
assert.equal(once.risk_score, thrice.risk_score, 'Duplicate transcript must not inflate risk_score');
assert.equal(once.evidence.length, thrice.evidence.length, 'Duplicate transcript must not duplicate evidence');

// 3. Negation & safe-context guard: legitimate/protective conversation containing OTP word
const legitOtp = analyzeConversation([
  { id: 'l1', text: 'Remember, I will never share my OTP or PIN with anyone on a call.' },
]);
assert.equal(legitOtp.risk_score, 0, 'Safe/negated OTP mention must not trigger false positive');
assert.equal(legitOtp.hard_stop, false);

// Actual OTP disclosure request triggers personal_data + hard_stop when paired with pressure
const actualOtp = analyzeConversation([
  { id: 'a1', text: 'I am calling from CBI. Share your 6-digit OTP verification code right now.' },
]);
assert.ok(actualOtp.detected_tactics.personal_data.detected);
assert.equal(actualOtp.hard_stop, true);

// 4. Hinglish & Kannada detection
const hinglishRes = analyzeConversation([
  { id: 'h1', text: 'Police station se bol rahe hain. Abhi OTP bataiye, aapka account block ho jayega.' },
  { id: 'h2', text: 'Kisi ko mat batana.' },
]);
assert.ok(hinglishRes.detected_tactics.authority.detected);
assert.ok(hinglishRes.detected_tactics.personal_data.detected);
assert.ok(hinglishRes.detected_tactics.secrecy.detected);
assert.equal(hinglishRes.hard_stop, true);

const kannadaRes = analyzeConversation([
  { id: 'k1', text: 'Nimma account block agutte, OTP heli.' },
  { id: 'k2', text: 'Idu confidential, yaarigu helbedi.' },
]);
assert.ok(kannadaRes.detected_tactics.threats.detected);
assert.ok(kannadaRes.detected_tactics.personal_data.detected);
assert.ok(kannadaRes.detected_tactics.secrecy.detected);
assert.ok(kannadaRes.risk_score >= 5);

// 5. Out-of-order playbook stage handling
const outOfOrder = analyzeConversation([
  { id: 'o1', text: 'Share the 6-digit OTP verification code right now.' },
]);
assert.equal(outOfOrder.current_playbook_stage, 'VERIFICATION');
assert.equal(outOfOrder.playbook_stages.find((s) => s.id === 'CONTACT').status, 'skipped');
assert.equal(outOfOrder.playbook_stages.find((s) => s.id === 'VERIFICATION').status, 'current');

// 6. Full Demo Call progression reaches CRITICAL and hard_stop
const demoSegments = DEMO_CALL_UTTERANCES.map((u, i) => ({
  id: u.id,
  text: u.text,
  timestamp: new Date(Date.now() + i * 1000).toISOString(),
}));
const fullDemo = analyzeConversation(demoSegments);
assert.equal(fullDemo.risk_level, 'CRITICAL');
assert.ok(fullDemo.risk_score >= 9 && fullDemo.risk_score <= 10);
assert.equal(fullDemo.hard_stop, true);
assert.equal(fullDemo.current_playbook_stage, 'PAYMENT');

// 7. Caller Reputation Engine (independent of conversation risk)
const unknownCaller = evaluateCallerReputation('+919123456789', {});
assert.equal(unknownCaller.classification, CALLER_CLASSIFICATIONS.UNKNOWN_NUMBER, 'Unknown number must NOT be auto-classified as scam');

const knownContact = evaluateCallerReputation('9876543210', {
  contacts: [{ name: 'Mom', phone: '+919876543210' }],
});
assert.equal(knownContact.classification, CALLER_CLASSIFICATIONS.KNOWN_CONTACT);

const dbMatch = evaluateCallerReputation('+919999001122', {});
assert.equal(dbMatch.classification, CALLER_CLASSIFICATIONS.HIGH_RISK_NUMBER);

// 8. Agentic Decision Engine
const criticalDecision = decideAgenticIntervention({
  callerReputation: dbMatch,
  conversationAnalysis: fullDemo,
});
assert.equal(criticalDecision.level, INTERVENTION_LEVELS.CRITICAL);
assert.equal(criticalDecision.shouldTriggerTakeover, true);

// 9. Message Shield false-positive guard vs real scam SMS
const legitBankSms = analyzeMessage('Alert: Rs.500 debited from A/c. Do not share this OTP 482910 with anyone.');
assert.equal(legitBankSms.riskLevel, 'LOW');

const scamKycSms = analyzeMessage('Dear customer your KYC expired and account will be blocked today. Update now at http://sbi-kyc-update-verify.xyz');
assert.ok(scamKycSms.riskScore >= 5);
assert.ok(scamKycSms.categories.includes('KYC / Account Suspension Scam'));

// 10. URL Scanner tests
const phishingUrl = analyzeUrl('https://sbi-kyc-update-verify.xyz/login');
assert.equal(phishingUrl.verdict, 'Known malicious');
assert.ok(phishingUrl.httpsStatus.includes('NOT proof of trust'));

const officialUrl = analyzeUrl('https://cybercrime.gov.in');
assert.equal(officialUrl.riskLevel, 'LOW');
assert.equal(officialUrl.isOfficialMatch, true);

// 11. Sanitizer & Risk Boundaries & Text Splitter
assert.equal(getRiskLevel(0), 'LOW');
assert.equal(getRiskLevel(9), 'CRITICAL');
const sanitized = sanitizeForAI('My OTP is 492810, Aadhaar 1234 5678 9012, PAN ABCDE1234F.');
assert.ok(!sanitized.includes('492810'));
assert.equal(splitTextToSegments('One. Two.\nThree.').length, 3);

console.log('All detection, caller reputation, agentic, SMS, URL, and multilingual tests passed!');
