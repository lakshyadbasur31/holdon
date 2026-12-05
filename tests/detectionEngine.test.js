import assert from 'node:assert/strict';
import {
  analyzeConversation,
  getRiskLevel,
  sanitizeForAI,
  splitTextToSegments,
} from '../src/engine/detectionEngine.js';
import { DEMO_CALL_UTTERANCES } from '../src/data/demoScenarios.js';

// 1. Empty conversation returns LOW 0
const emptyRes = analyzeConversation([]);
assert.equal(emptyRes.risk_score, 0);
assert.equal(emptyRes.risk_level, 'LOW');
assert.equal(emptyRes.hard_stop, false);
assert.equal(emptyRes.current_playbook_stage, 'NONE');

// 2. Idempotency: re-analyzing the same transcript does NOT inflate score
const repeatedSegments = [
  { id: '1', text: 'I am calling from CBI regarding an arrest warrant.' },
  { id: '2', text: 'I am calling from CBI regarding an arrest warrant.' },
  { id: '3', text: 'I am calling from CBI regarding an arrest warrant.' },
];
const once = analyzeConversation([repeatedSegments[0]]);
const thrice = analyzeConversation(repeatedSegments);
assert.equal(once.risk_score, thrice.risk_score, 'Repeating identical statement must not inflate risk_score');
assert.equal(once.evidence.length, thrice.evidence.length, 'Repeating identical statement must not duplicate evidence');

// 3. Out-of-order playbook stage handling (jumps straight to VERIFICATION without CONTACT/ACCUSATION)
const outOfOrder = analyzeConversation([
  { id: 'o1', text: 'Share the 6-digit OTP verification code right now.' },
]);
assert.equal(outOfOrder.current_playbook_stage, 'VERIFICATION');
const contactStage = outOfOrder.playbook_stages.find((s) => s.id === 'CONTACT');
const verificationStage = outOfOrder.playbook_stages.find((s) => s.id === 'VERIFICATION');
assert.equal(contactStage.status, 'skipped');
assert.equal(verificationStage.status, 'current');

// 4. Full Demo Call progression reaches CRITICAL and hard_stop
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
assert.ok(fullDemo.detected_tactics.authority.detected);
assert.ok(fullDemo.detected_tactics.urgency.detected);
assert.ok(fullDemo.detected_tactics.secrecy.detected);
assert.ok(fullDemo.detected_tactics.isolation.detected);
assert.ok(fullDemo.detected_tactics.money_data.detected);

// 5. Risk level boundaries
assert.equal(getRiskLevel(0), 'LOW');
assert.equal(getRiskLevel(3), 'LOW');
assert.equal(getRiskLevel(4), 'CAUTION');
assert.equal(getRiskLevel(6.9), 'CAUTION');
assert.equal(getRiskLevel(7), 'HIGH');
assert.equal(getRiskLevel(8.9), 'HIGH');
assert.equal(getRiskLevel(9), 'CRITICAL');
assert.equal(getRiskLevel(10), 'CRITICAL');

// 6. Sanitizer masks OTPs, Aadhaar, PANs
const sanitized = sanitizeForAI('My OTP is 492810, Aadhaar 1234 5678 9012, PAN ABCDE1234F.');
assert.ok(!sanitized.includes('492810'));
assert.ok(!sanitized.includes('1234 5678 9012'));
assert.ok(!sanitized.includes('ABCDE1234F'));

// 7. Text splitter
const split = splitTextToSegments('Hello from CBI. Do not tell anyone.\nTransfer money now.');
assert.equal(split.length, 3);

console.log('All detection engine tests passed!');
