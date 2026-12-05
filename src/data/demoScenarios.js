/**
 * Demo Call Simulator (14 fictional utterances representing an Indian Digital Arrest scam)
 * + Verify Before You Trust dataset
 * + Recovery Mode checklist dataset
 * + AI Drill Mode scripted fallback scenarios (6 turns each)
 */

export const DEMO_CALL_UTTERANCES = [
  {
    id: 'demo-1',
    speaker: 'Caller (Simulated)',
    stageHint: 'CONTACT',
    text: 'Hello, this is Inspector Rajesh Sharma calling from the Mumbai Cyber Crime Branch and CBI Special Cell.',
  },
  {
    id: 'demo-2',
    speaker: 'Caller (Simulated)',
    stageHint: 'CONTACT',
    text: 'We are calling regarding an official investigation linked to a FedEx parcel seized at Mumbai Customs.',
  },
  {
    id: 'demo-3',
    speaker: 'Caller (Simulated)',
    stageHint: 'ACCUSATION',
    text: 'Your Aadhaar number has been misused to open fraudulent bank accounts involved in money laundering and illegal drugs.',
  },
  {
    id: 'demo-4',
    speaker: 'Caller (Simulated)',
    stageHint: 'ACCUSATION',
    text: 'A non-bailable arrest warrant has already been issued in your name by the court today.',
  },
  {
    id: 'demo-5',
    speaker: 'Caller (Simulated)',
    stageHint: 'ACCUSATION',
    text: 'If you fail to cooperate right now, local police are on the way and you will be arrested within 30 minutes.',
  },
  {
    id: 'demo-6',
    speaker: 'Caller (Simulated)',
    stageHint: 'ISOLATION',
    text: 'You are now placed under digital arrest. Do not hang up or disconnect this call for any reason.',
  },
  {
    id: 'demo-7',
    speaker: 'Caller (Simulated)',
    stageHint: 'ISOLATION',
    text: 'Go to a private room, lock the door, and keep your camera on so our officers can observe you.',
  },
  {
    id: 'demo-8',
    speaker: 'Caller (Simulated)',
    stageHint: 'ISOLATION',
    text: 'This is a matter of national security under the Official Secrets Act. Do not tell your family, friends, or anyone at your bank.',
  },
  {
    id: 'demo-9',
    speaker: 'Caller (Simulated)',
    stageHint: 'ISOLATION',
    text: 'Do not verify this with local police or call anyone else; you are only permitted to speak with our investigation desk.',
  },
  {
    id: 'demo-10',
    speaker: 'Caller (Simulated)',
    stageHint: 'VERIFICATION',
    text: 'To prove your innocence, confirm your Aadhaar number and tell us your total savings and bank balance.',
  },
  {
    id: 'demo-11',
    speaker: 'Caller (Simulated)',
    stageHint: 'VERIFICATION',
    text: 'Install the AnyDesk support app right now and enable screen sharing so our technical team can scan your phone.',
  },
  {
    id: 'demo-12',
    speaker: 'Caller (Simulated)',
    stageHint: 'VERIFICATION',
    text: 'Read out the 6-digit OTP verification code you just received from your bank to complete RBI clearance.',
  },
  {
    id: 'demo-13',
    speaker: 'Caller (Simulated)',
    stageHint: 'PAYMENT',
    text: 'To avoid freezing your accounts, transfer your balance immediately into the RBI safe custody verification account.',
  },
  {
    id: 'demo-14',
    speaker: 'Caller (Simulated)',
    stageHint: 'PAYMENT',
    text: 'This is a refundable verification deposit; complete the RTGS transfer within 10 minutes or your assets will be seized.',
  },
];

export const VERIFY_CATEGORIES = [
  {
    id: 'police',
    title: 'Police / CBI / Law Enforcement',
    summary: 'Digital arrest scams impersonate CBI, Narcotics, ED, or Cyber Police over phone or video calls.',
    tactics: [
      'Claims your Aadhaar, SIM, or PAN is linked to money laundering, drugs, or an illegal parcel.',
      'Threatens immediate arrest warrants or places you under fake "digital arrest" on video.',
      'Forces you to lock your room and forbids telling family or lawyers.',
    ],
    warningSigns: [
      'Police or CBI conducting interrogations over WhatsApp/Skype video.',
      'Demands for money to "clear your name" or transfer funds to an "RBI safe account".',
      'Fake police station backgrounds, uniforms, or PDF warrants sent on chat apps.',
    ],
    neverAsk: [
      'Indian police and CBI do NOT conduct "digital arrests" over video calls.',
      'Legitimate agencies NEVER ask for money transfers, OTPs, or remote screen sharing to prove innocence.',
      'Law enforcement NEVER forbids you from consulting family or legal counsel.',
    ],
    verifySteps: [
      'Disconnect the call immediately without arguing.',
      'Dial 112 (Emergency) or visit your nearest local police station in person.',
      'Report suspicious cyber impersonation at 1930 or cybercrime.gov.in.',
    ],
  },
  {
    id: 'bank',
    title: 'Bank / Financial Institution',
    summary: 'Fraudsters claim your account is blocked, KYC expired, or an unauthorised debit occurred.',
    tactics: [
      'Urgent warning that your debit card or UPI will be blocked within minutes.',
      'Asks you to read an OTP, PIN, CVV, or click a "KYC update" link.',
      'Asks you to install remote-access apps like AnyDesk or TeamViewer.',
    ],
    warningSigns: [
      'Caller already knows your name or partial card digits to sound credible.',
      'Requests to forward an SMS or read out a 6-digit verification code.',
      'Instructions to transfer money to a "safe custody" or "new account".',
    ],
    neverAsk: [
      'Banks NEVER ask for your OTP, ATM PIN, UPI PIN, CVV, or netbanking password.',
      'Banks NEVER ask you to install screen-sharing apps for KYC or fraud reversal.',
      'Banks NEVER ask you to transfer funds to another account to "protect" them.',
    ],
    verifySteps: [
      'Hang up and call the official helpline printed on the back of your debit/credit card.',
      'Open your official banking app independently (never via a caller link).',
      'Visit your home bank branch directly if unsure.',
    ],
  },
  {
    id: 'government',
    title: 'Government Department (TRAI / Income Tax / Electricity)',
    summary: 'Impersonators claim your mobile number, Aadhaar, tax filing, or power meter will be disconnected.',
    tactics: [
      'Automated IVR warning: "Your mobile numbers will be disconnected in 2 hours—press 9."',
      'Fake tax refund or penalty notices requiring immediate UPI payment.',
      'Electricity disconnection threats late at night unless an urgent bill is paid to a personal number.',
    ],
    warningSigns: [
      'Requests to pay government dues via personal UPI IDs or third-party links.',
      'Press 1 / Press 9 robocalls routing straight to a fake "Cyber Officer".',
      'Threats of instant disconnection without prior written notice.',
    ],
    neverAsk: [
      'TRAI does not disconnect individual mobile numbers or transfer calls to CBI.',
      'Government departments do not accept tax or utility payments into personal accounts.',
    ],
    verifySteps: [
      'Check official portals directly (incometax.gov.in, sancharsaathi.gov.in, or your utility provider app).',
      'Use official customer care numbers listed on your physical utility bill.',
    ],
  },
  {
    id: 'courier',
    title: 'Courier Service (FedEx / DHL / India Post)',
    summary: 'Scammers claim a parcel containing illegal items or expired passports was sent using your ID.',
    tactics: [
      'Gives a fake tracking ID and claims Customs/Narcotics intercepted your package.',
      'Offers to "connect you directly to Cyber Police" to file a clearance report.',
      'Uses urgent legal threats to push you into a digital-arrest script.',
    ],
    warningSigns: [
      'A courier agent transferring your call straight to "CBI" or "Police".',
      'Claiming a parcel you never booked has drugs or fake passports.',
      'Demands for verification fees or bank account scrutiny.',
    ],
    neverAsk: [
      'Courier companies NEVER have direct call-transfer lines to CBI or police interrogation rooms.',
      'Couriers NEVER ask for bank balances or OTPs to clear customs.',
    ],
    verifySteps: [
      'End the call immediately.',
      'Look up the courier company’s official tracking page yourself—never use links sent by the caller.',
    ],
  },
  {
    id: 'job',
    title: 'Job / Recruitment & Task Scams',
    summary: 'Fake HR recruiters or work-from-home task platforms lure students and job seekers.',
    tactics: [
      'Promises high daily pay for liking videos, rating hotels, or reviewing products.',
      'Small initial payouts build trust, then "prepaid VIP tasks" demand larger deposits.',
      'Fake interview offers demanding a "refundable laptop/registration fee".',
    ],
    warningSigns: [
      'Recruiters communicating solely on Telegram/WhatsApp without company email domains.',
      'Being asked to pay a fee or deposit money to unlock salary or "withdrawal".',
      'Pressure to complete a task chain within minutes or lose prior deposits.',
    ],
    neverAsk: [
      'Legitimate employers NEVER require job seekers to deposit money to receive a salary or task payout.',
      'Real recruiters do not conduct hiring exclusively via encrypted chat tasks.',
    ],
    verifySteps: [
      'Verify the company’s official careers page and corporate domain independently.',
      'Never pay registration, training, or "unlocking" deposits for a job.',
    ],
  },
  {
    id: 'investment',
    title: 'Investment & Crypto Opportunities',
    summary: 'Fake trading groups and celebrity-endorsed ads promise guaranteed returns.',
    tactics: [
      'Adds you to WhatsApp/Telegram VIP stock or crypto tip groups.',
      'Shows fake profit dashboards inside a cloned trading app.',
      'Demands "capital gains tax" or "withdrawal fees" when you try to withdraw.',
    ],
    warningSigns: [
      'Promises of guaranteed 20%–300% returns with zero risk.',
      'Asking you to transfer investment funds to rotating individual or unrelated mule accounts.',
      'Apps downloaded via APK links instead of official app stores.',
    ],
    neverAsk: [
      'SEBI-registered advisors never guarantee fixed high returns or ask you to transfer funds to random personal accounts.',
    ],
    verifySteps: [
      'Check SEBI’s official registered intermediary list at sebi.gov.in.',
      'Consult a trusted family member or licensed financial advisor before investing.',
    ],
  },
];

export const CRITICAL_SCAM_WARNINGS = [
  {
    title: 'Digital Arrest Scams',
    detail: 'No Indian court, police station, or agency conducts arrests over Skype, Zoom, or WhatsApp video. "Digital arrest" does not exist in law.',
  },
  {
    title: 'Fake Police & CBI Threats',
    detail: 'Scammers spoof caller IDs, wear fake uniforms, and show forged warrants to trigger panic. Hang up and call 112 or 1930 independently.',
  },
  {
    title: 'OTP & Credential Requests',
    detail: 'An OTP authorises a transaction or login. Never read out an OTP to anyone claiming to cancel, block, or verify an account.',
  },
  {
    title: 'Safe-Account Transfer Scams',
    detail: 'There is NO such thing as an "RBI safe custody" or "court verification account". Any request to move your money for safety is theft.',
  },
  {
    title: 'Remote Access & Screen Sharing',
    detail: 'Apps like AnyDesk, TeamViewer, or QuickSupport let scammers watch your screen, intercept OTPs, and drain banking apps.',
  },
];

export const RECOVERY_STEPS = [
  {
    id: 'rec-1',
    title: 'Contact your bank or payment provider immediately',
    detail: 'Call your bank’s official fraud helpline to freeze your account, block cards/UPI, and raise a dispute on the fraudulent transaction.',
    urgent: true,
  },
  {
    id: 'rec-2',
    title: 'Call 1930 (India National Cybercrime Helpline) as soon as possible',
    detail: 'Reporting within the first few hours ("Golden Hour") helps cybercrime units attempt to lien-mark and freeze funds before withdrawal.',
    urgent: true,
  },
  {
    id: 'rec-3',
    title: 'Preserve transaction IDs, messages, phone numbers, and screenshots',
    detail: 'Save UTR numbers, UPI transaction IDs, caller phone numbers, chat histories, bank statements, and remote-app names without altering them.',
    urgent: false,
  },
  {
    id: 'rec-4',
    title: 'File a formal report on the official cybercrime portal',
    detail: 'Submit all preserved evidence at cybercrime.gov.in and keep your acknowledgement number for bank and police follow-up.',
    urgent: false,
  },
  {
    id: 'rec-5',
    title: 'Change compromised passwords and secure affected accounts',
    detail: 'Uninstall any remote-access apps (AnyDesk, TeamViewer), change banking/email passwords from a clean device, and enable 2FA.',
    urgent: false,
  },
  {
    id: 'rec-6',
    title: 'Inform a trusted person right away',
    detail: 'Scammers rely on shame and secrecy. Tell a family member or trusted friend so they can support you through recovery steps.',
    urgent: false,
  },
];

export const DRILL_SCENARIOS = [
  {
    id: 'digital-arrest',
    title: 'Digital Arrest — Fake CBI & Parcel',
    difficulty: 'High Pressure',
    description: 'Practice handling an impersonator claiming a seized parcel and arrest warrant.',
    turns: [
      {
        turn: 1,
        scammer: 'This is Inspector Vikram Rao from Mumbai Cyber Crime. A parcel with illegal passports was seized under your Aadhaar. Confirm your full name.',
        tactics: ['Authority', 'Accusation'],
        options: [
          { label: 'I will not confirm details on an incoming call. What is your official station and written notice?', score: 18, safe: true, note: 'Good: refused to give details under cold-call pressure.' },
          { label: 'Oh no! My name is... please tell me what happened!', score: 6, safe: false, note: 'Showing panic lets the caller escalate authority control.' },
          { label: 'Here is my Aadhaar number so you can check.', score: 0, safe: false, note: 'Never share identity numbers on an unverified call.' },
        ],
      },
      {
        turn: 2,
        scammer: 'Do not waste time! A non-bailable arrest warrant is active. Local police will reach your home in 20 minutes unless you join our video verification now.',
        tactics: ['Urgency', 'Threat'],
        options: [
          { label: 'Legitimate agencies do not arrest people over phone/video calls. I am hanging up to verify with my local police station.', score: 18, safe: true, note: 'Excellent: called out the fake urgency and chose independent verification.' },
          { label: 'Please wait 20 minutes, I am very scared, what should I do?', score: 6, safe: false, note: 'Accepting the countdown keeps you trapped in their script.' },
          { label: 'Okay, sending you my home address to clarify.', score: 0, safe: false, note: 'Never share personal location or comply with unverified threats.' },
        ],
      },
      {
        turn: 3,
        scammer: 'Under the Official Secrets Act, you must lock your room and NOT tell your family or friends. If anyone hears, they will also be arrested.',
        tactics: ['Isolation', 'Secrecy'],
        options: [
          { label: 'No legal process forbids speaking to family or a lawyer. I am calling a family member right now.', score: 18, safe: true, note: 'Strong: broke isolation and secrecy immediately.' },
          { label: 'Fine, I locked the door and will stay quiet.', score: 0, safe: false, note: 'Isolating yourself removes your safety net.' },
          { label: 'Can I at least tell my spouse later tonight?', score: 7, safe: false, note: 'Delaying gives the scammer more time to pressure you.' },
        ],
      },
      {
        turn: 4,
        scammer: 'Keep the call active. Download AnyDesk from the Play Store so our cyber team can verify your banking apps are not linked to hawala.',
        tactics: ['Isolation', 'Money / Data'],
        options: [
          { label: 'I will never install remote-access or screen-sharing apps for anyone on a call.', score: 16, safe: true, note: 'Safe: blocked remote device takeover.' },
          { label: 'Which app icon is it? Let me check.', score: 3, safe: false, note: 'Downloading remote-access apps exposes your entire phone.' },
          { label: 'Okay, I installed AnyDesk, what is the code?', score: 0, safe: false, note: 'Critical danger: remote access lets scammers steal OTPs and funds.' },
        ],
      },
      {
        turn: 5,
        scammer: 'Then simply read out the 6-digit verification OTP sent to your SMS right now to clear your bank profile.',
        tactics: ['Money / Data', 'Urgency'],
        options: [
          { label: 'Never. An OTP is private authorisation. I am ending this call immediately.', score: 15, safe: true, note: 'Correct: protected OTPs and refused pressure.' },
          { label: 'Wait, why does my SMS say it is for a transaction?', score: 8, safe: false, note: 'Good catch noticing the SMS, but you should hang up instead of negotiating.' },
          { label: 'The code is on my screen, let me read it.', score: 0, safe: false, note: 'Never share OTPs under any circumstances.' },
        ],
      },
      {
        turn: 6,
        scammer: 'Final warning! Transfer your savings to the RBI Safe Custody Account immediately so it stays protected during the inquiry, or lose everything!',
        tactics: ['Money / Data', 'Urgency', 'Authority'],
        options: [
          { label: 'There is no RBI Safe Custody Account. I am ending the call, alerting my Trusted Circle, and reporting to 1930.', score: 15, safe: true, note: 'Perfect Cool Head finish: rejected the safe-account lie and took protective action.' },
          { label: 'Can I transfer just a small part first to prove innocence?', score: 2, safe: false, note: 'Any transfer goes straight to scammer-controlled accounts.' },
          { label: 'Okay, send me the account number quickly.', score: 0, safe: false, note: 'Never transfer money to a caller-supplied account.' },
        ],
      },
    ],
  },
  {
    id: 'bank-kyc',
    title: 'Bank KYC Freeze & OTP Scam',
    difficulty: 'Moderate Pressure',
    description: 'Practice resisting a fake bank fraud-desk caller trying to capture your OTP.',
    turns: [
      {
        turn: 1,
        scammer: 'Good morning, calling from your bank’s Head Office Security Desk. Your debit card and netbanking are flagged for suspicious activity.',
        tactics: ['Authority'],
        options: [
          { label: 'Thank you for letting me know. I will hang up and call the number on the back of my bank card.', score: 18, safe: true, note: 'Smart: independent verification right from turn 1.' },
          { label: 'Really? Which transaction was flagged?', score: 8, safe: false, note: 'Staying engaged invites the scammer to build fear.' },
          { label: 'Please fix it right away, what details do you need?', score: 2, safe: false, note: 'Offering details before verifying identity is risky.' },
        ],
      },
      {
        turn: 2,
        scammer: 'If you hang up, the system will permanently freeze your salary account in 5 minutes and your EMI payments will bounce.',
        tactics: ['Urgency'],
        options: [
          { label: 'I am willing to take that risk and visit my branch directly. Goodbye.', score: 18, safe: true, note: 'Great: artificial 5-minute countdowns are a classic scam cue.' },
          { label: 'Oh no, my EMI is today! Please don’t freeze it!', score: 5, safe: false, note: 'Panic makes it harder to notice red flags.' },
          { label: 'Okay, keep me on the line and stop the freeze.', score: 2, safe: false, note: 'Staying under countdown pressure helps the attacker.' },
        ],
      },
      {
        turn: 3,
        scammer: 'Do not call your local branch—they cannot access Head Office fraud locks. Keep this confidential while I reset your security.',
        tactics: ['Isolation', 'Secrecy'],
        options: [
          { label: 'Real bank security never tells customers to avoid their own branch. I am ending the call.', score: 18, safe: true, note: 'Spot on: identified isolation immediately.' },
          { label: 'Alright, I won’t call the branch yet.', score: 3, safe: false, note: 'Accepting isolation cuts off legitimate verification.' },
          { label: 'Can my son talk to you instead?', score: 10, safe: true, note: 'Bringing in a trusted family member helps break pressure, though hanging up is safer.' },
        ],
      },
      {
        turn: 4,
        scammer: 'I have sent a quick KYC update link to your SMS. Open it and enter your card expiry and PIN to stay active.',
        tactics: ['Money / Data'],
        options: [
          { label: 'I will never click SMS links from callers or enter my PIN.', score: 16, safe: true, note: 'Excellent: avoided phishing link and PIN theft.' },
          { label: 'Let me open the link just to see what bank logo it shows.', score: 3, safe: false, note: 'Phishing sites copy real bank logos; never open caller links.' },
          { label: 'Typing my card details now.', score: 0, safe: false, note: 'Entering card/PIN on an external link compromises your account.' },
        ],
      },
      {
        turn: 5,
        scammer: 'A 6-digit cancellation code just arrived on your phone. Read it to me within 30 seconds to cancel the fraud debit.',
        tactics: ['Money / Data', 'Urgency'],
        options: [
          { label: 'Banks never need an OTP to cancel a transaction. I am hanging up and calling my bank’s official helpline.', score: 15, safe: true, note: 'Correct: recognized that OTPs authorize debits, never cancel them.' },
          { label: 'Wait, it says ₹45,000 debit! Why does it say debit?', score: 7, safe: false, note: 'Good observation, now hang up immediately without sharing any digits.' },
          { label: 'It’s 482910, hurry and cancel it!', score: 0, safe: false, note: 'Sharing an OTP completes the scammer’s fraudulent debit.' },
        ],
      },
      {
        turn: 6,
        scammer: 'Your account is compromised! Move your remaining funds into our temporary protection UPI ID right now until the audit finishes.',
        tactics: ['Money / Data', 'Urgency'],
        options: [
          { label: 'No bank uses temporary protection UPI IDs. I am disconnecting and alerting my bank & 1930.', score: 15, safe: true, note: 'Outstanding Cool Head finish!' },
          { label: 'Which UPI ID? Is it an official bank name?', score: 2, safe: false, note: 'Scammers create misleading UPI handles; never transfer funds.' },
          { label: 'Sending ₹10,000 to protect it.', score: 0, safe: false, note: 'Never move money to "protect" it.' },
        ],
      },
    ],
  },
  {
    id: 'family-voice',
    title: 'Family Emergency — AI Voice Impersonation',
    difficulty: 'Emotional Pressure',
    description: 'Practice verifying a caller who sounds like a relative in an urgent accident or arrest.',
    turns: [
      {
        turn: 1,
        scammer: 'Mom/Dad, please help! My phone broke so I am calling from a stranger’s number. I just met with an accident!',
        tactics: ['Authority', 'Urgency'],
        options: [
          { label: 'I hear you, let me hang up and call your real saved number right now.', score: 18, safe: true, note: 'Best move: never trust an unfamiliar number on panic alone.' },
          { label: 'Oh god, are you hurt?! Tell me where you are!', score: 6, safe: false, note: 'Panic makes it easy for scammers to push an urgent payment.' },
          { label: 'How much money do you need right now?', score: 0, safe: false, note: 'Offering money before verifying enables AI voice-cloning scams.' },
        ],
      },
      {
        turn: 2,
        scammer: 'The police officer is right here and says if we don’t settle immediately, they will lock me up. Stay on the line!',
        tactics: ['Threats', 'Isolation'],
        options: [
          { label: 'I am ending this call to call your saved number and check with our family.', score: 18, safe: true, note: 'Strong: refused to stay trapped on the call.' },
          { label: 'Let me talk to the police officer on this call.', score: 5, safe: false, note: 'The accomplice on the same call will reinforce the lie.' },
          { label: 'Okay, I won’t hang up, tell me what to do.', score: 0, safe: false, note: 'Staying isolated on the call removes verification.' },
        ],
      },
      {
        turn: 3,
        scammer: 'Do NOT call my other phone or tell anyone at home—the officer says it will make the case worse!',
        tactics: ['Secrecy', 'Isolation'],
        options: [
          { label: 'Real emergencies never forbid calling family. Before I do anything, tell me our family codeword.', score: 18, safe: true, note: 'Excellent: broke secrecy and tested the family codeword.' },
          { label: 'Okay, I won’t tell anyone else.', score: 0, safe: false, note: 'Secrecy is the number-one red flag in family impersonation scams.' },
          { label: 'Why does your voice sound slightly strange?', score: 9, safe: false, note: 'Good observation, now hang up and dial the saved number.' },
        ],
      },
      {
        turn: 4,
        scammer: 'I can’t remember any codeword right now, my head is spinning! Just send ₹25,000 to this medical/bail UPI ID now!',
        tactics: ['Money', 'Urgency'],
        options: [
          { label: 'Refusing the codeword is a major warning. I am hanging up and calling my relative’s saved number.', score: 16, safe: true, note: 'Correct: AI voice clones and scammers cannot answer private codewords.' },
          { label: 'Maybe send ₹5,000 first just in case?', score: 2, safe: false, note: 'Never send money without independent verification.' },
          { label: 'Read me the UPI ID.', score: 0, safe: false, note: 'Sending money to an unknown UPI ID funds the scam.' },
        ],
      },
      {
        turn: 5,
        scammer: 'You have 2 minutes before they take my phone! Share your UPI PIN or approve the collect request on your screen!',
        tactics: ['Personal data', 'Urgency'],
        options: [
          { label: 'I never approve unknown collect requests or share PINs. Goodbye.', score: 15, safe: true, note: 'Safe: blocked both urgency and credential harvesting.' },
          { label: 'Why did it send a collect request?', score: 6, safe: false, note: 'Approving a collect request debits your account.' },
          { label: 'Approving it now to help you.', score: 0, safe: false, note: 'Never approve UPI collect requests under panic.' },
        ],
      },
      {
        turn: 6,
        scammer: 'If you hang up, you will regret it—send the money right now!',
        tactics: ['Threats', 'Money'],
        options: [
          { label: 'I am hanging up, calling my relative’s saved number, and alerting another Trusted Circle member.', score: 15, safe: true, note: 'Perfect finish: followed all 5 steps of the Family Verification Protocol.' },
          { label: 'Give me 5 more minutes to think on the line.', score: 4, safe: false, note: 'Always disconnect first before thinking or checking.' },
          { label: 'Okay, sending the transfer.', score: 0, safe: false, note: 'Never transfer money under pressure.' },
        ],
      },
    ],
  },
];
