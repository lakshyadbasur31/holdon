/**
 * HoldOn Live — Scam Shield SMS & Message Analysis Engine
 * Analyses pasted or explicitly shared SMS/chat messages.
 * Never accesses private SMS or WhatsApp without explicit user share or permission.
 */

const LEGIT_INFO_GUARD =
  /\b(do not share this otp|never share (your )?otp|for your security,? do not share|if not done by you,? call|alert: rs\.|debited from a\/c|credited to a\/c)\b/i;

const MESSAGE_RULES = [
  {
    id: 'msg_kyc_block',
    category: 'KYC / Account Suspension Scam',
    weight: 3.0,
    pattern: /\b(kyc.{0,20}(expired|suspended|blocked|pending|update)|pan.{0,15}update|account.{0,20}(will be )?(blocked|suspended|closed|frozen)|sim.{0,15}(blocked|deactivated)|aapka account block|nimma account block|khata band)\b/i,
    explanation: 'Threatens sudden bank, PAN, KYC, or SIM suspension to force urgent action.',
  },
  {
    id: 'msg_bank_alert_fake',
    category: 'Fake Bank / Utility Alert',
    weight: 2.5,
    pattern: /\b(electricity.{0,20}(disconnect|cut)|power.{0,15}disconnect|bill.{0,15}overdue.{0,20}tonight|unauthorised.{0,15}(debit|transaction).{0,25}click|sbi|hdfc|icici|axis).{0,35}(verify|update|link|click|call)/i,
    explanation: 'Combines an urgent bank or utility alert with a link or unknown callback number.',
  },
  {
    id: 'msg_delivery_scam',
    category: 'Fake Delivery Notification',
    weight: 2.4,
    pattern: /\b(parcel|package|courier|india post|fedex|dhl|delhivery).{0,35}(customs|address incomplete|held|seized|redelivery fee|pay rs|click)\b/i,
    explanation: 'Claims a parcel needs an address update, customs fee, or link click.',
  },
  {
    id: 'msg_prize_lottery',
    category: 'Prize / Lottery Scam',
    weight: 3.0,
    pattern: /\b(congratulations|you have won|lottery|lucky draw|kbc|jackpot|claim your prize|processing fee.{0,20}prize|crore|reward points.{0,20}expire)\b/i,
    explanation: 'Promises unexpected prize money, rewards, or lottery winnings.',
  },
  {
    id: 'msg_job_task',
    category: 'Fake Job / Task Fraud',
    weight: 2.6,
    pattern: /\b(part[- ]?time job|work from home|earn rs\.?\s*\d{3,5}\s*(daily|per day)|like youtube videos|telegram.{0,20}task|prepaid task|hotel rating job|hr manager.{0,20}selected)\b/i,
    explanation: 'Offers unusually high daily pay for simple online tasks or unverified HR offers.',
  },
  {
    id: 'msg_investment',
    category: 'Investment / Trading Fraud',
    weight: 2.8,
    pattern: /\b(guaranteed profit|double your money|vip trading|crypto signal|200% return|sebi insider|join whatsapp group.{0,20}stock|withdrawal tax)\b/i,
    explanation: 'Promises guaranteed returns or directs you to unverified VIP trading groups.',
  },
  {
    id: 'msg_otp_credential',
    category: 'OTP / Credential Harvesting',
    weight: 3.0,
    respectLegitGuard: true,
    pattern: /\b(send|share|reply|forward|enter|batao|bataiye|heli).{0,20}(otp|pin|cvv|password|mpin|card details)\b/i,
    explanation: 'Asks you to send, reply with, or enter an OTP, PIN, CVV, or password.',
  },
  {
    id: 'msg_payment_impersonation',
    category: 'Impersonation / Urgent Payment Request',
    weight: 2.7,
    pattern: /\b(lost my phone|new number|urgent money|send via upi|pay immediately|scan.{0,15}qr to receive|approve.{0,15}collect request|hospital emergency.{0,20}transfer)\b/i,
    explanation: 'Pressures an urgent UPI payment, QR scan to "receive" money, or friend/family emergency transfer.',
  },
  {
    id: 'msg_phishing_link',
    category: 'Suspicious Link / APK',
    weight: 2.2,
    pattern: /(https?:\/\/[^\s]+|bit\.ly\/|tinyurl\.com\/|t\.co\/|\.apk\b)/i,
    explanation: 'Contains an embedded URL, shortened link, or APK download.',
  },
];

export function analyzeMessage(rawText = '') {
  const text = (rawText || '').trim();
  if (!text) {
    return {
      riskScore: 0,
      riskLevel: 'LOW',
      categories: [],
      highlights: [],
      urls: [],
      recommendedAction: 'Paste or share a suspicious SMS or message to check it.',
      reportGuidance: [],
    };
  }

  const isLegitOtpAlert = LEGIT_INFO_GUARD.test(text);
  const categories = [];
  const highlights = [];
  let score = 0;

  for (const rule of MESSAGE_RULES) {
    if (rule.respectLegitGuard && isLegitOtpAlert) continue;
    const match = text.match(rule.pattern);
    if (!match) continue;

    score += rule.weight;
    if (!categories.includes(rule.category)) {
      categories.push(rule.category);
    }
    highlights.push({
      id: rule.id,
      matchedText: match[0],
      category: rule.category,
      explanation: rule.explanation,
    });
  }

  // If message explicitly tells user NEVER to share OTP and contains no phishing URL, reduce false-positive score
  if (isLegitOtpAlert && highlights.length === 0) {
    return {
      riskScore: 1.0,
      riskLevel: 'LOW',
      categories: ['Informational / Security Warning'],
      highlights: [],
      urls: [],
      isLikelyLegitWarning: true,
      recommendedAction:
        'This appears to be a standard bank security alert warning you NOT to share your OTP. Still verify inside your official bank app.',
      reportGuidance: [],
    };
  }

  const urls = [...new Set((text.match(/https?:\/\/[^\s<>"']+/gi) || []).map((u) => u.trim()))];
  const finalScore = Math.min(10, Math.round(score * 10) / 10);
  const riskLevel =
    finalScore >= 7.5 ? 'CRITICAL' : finalScore >= 5 ? 'HIGH' : finalScore >= 2.5 ? 'CAUTION' : 'LOW';

  let recommendedAction = 'No clear scam indicators found, but never click unknown links or share OTPs.';
  if (riskLevel === 'CRITICAL' || riskLevel === 'HIGH') {
    recommendedAction =
      'Do NOT click any link, scan any QR code, or reply. Delete or report the message and block the sender.';
  } else if (riskLevel === 'CAUTION') {
    recommendedAction =
      'Verify independently using the company’s official app or website—not via links or numbers inside this message.';
  }

  const reportGuidance = [
    'Forward suspicious scam SMS / report Unsolicited Commercial Communication on Chakshu (sancharsaathi.gov.in).',
    'Block and report the sender inside your SMS or messaging app.',
    'If you clicked a link or shared credentials, open Recovery immediately or call 1930.',
  ];

  return {
    riskScore: finalScore,
    riskLevel,
    categories,
    highlights,
    urls,
    recommendedAction,
    reportGuidance,
  };
}
