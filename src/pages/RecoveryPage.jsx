import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckSquare,
  ExternalLink,
  LifeBuoy,
  PhoneCall,
  Square,
} from 'lucide-react';
import { dialPhoneNumber } from '../services/nativeBridge';

const INCIDENT_TYPES = [
  { id: 'money', label: 'Transferred money / made a UPI or bank payment' },
  { id: 'otp', label: 'Shared an OTP or password' },
  { id: 'bank', label: 'Shared banking / card / CVV / PIN details' },
  { id: 'remote', label: 'Installed a remote-access app (AnyDesk / TeamViewer / APK)' },
  { id: 'id_docs', label: 'Shared Aadhaar / PAN / identity documents' },
  { id: 'link', label: 'Clicked a suspicious link or entered info on a site' },
];

export default function RecoveryPage() {
  const [selected, setSelected] = useState(['money']);

  const toggle = (id) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));
  };

  const has = (id) => selected.includes(id);

  const steps = [];
  if (has('money') || has('bank') || has('otp')) {
    steps.push({
      urgent: true,
      title: 'Call your bank’s official fraud helpline immediately',
      detail: 'Ask to freeze your account, block debit/credit cards, disable UPI, and dispute the transaction.',
    });
    steps.push({
      urgent: true,
      title: 'Call 1930 (India Financial Cybercrime Helpline) right now',
      detail: 'Quick reporting helps cybercrime cells attempt to freeze transferred funds before withdrawal.',
    });
  }
  if (has('remote')) {
    steps.push({
      urgent: true,
      title: 'Disconnect Wi-Fi/mobile data and uninstall the remote-access app safely',
      detail: 'Remove AnyDesk, TeamViewer, QuickSupport, or unknown APKs immediately. Then scan your phone.',
    });
  }
  if (has('otp') || has('bank') || has('link') || has('remote')) {
    steps.push({
      urgent: false,
      title: 'Change affected passwords from a clean, trusted device',
      detail: 'Update netbanking, UPI PINs, email passwords, and enable two-factor authentication.',
    });
  }
  if (has('id_docs')) {
    steps.push({
      urgent: false,
      title: 'Lock biometrics & monitor identity misuse',
      detail: 'Use official UIDAI mAadhaar/myAadhaar portal to lock biometrics and alert your bank about exposed KYC docs.',
    });
  }

  // Always include evidence preservation & cybercrime portal
  steps.push({
    urgent: false,
    title: 'Preserve transaction IDs, UTR numbers, caller numbers, and screenshots',
    detail: 'Keep unedited SMS alerts, UPI IDs, and chat screenshots ready for police and bank verification.',
  });
  steps.push({
    urgent: false,
    title: 'File a formal complaint at cybercrime.gov.in',
    detail: 'Submit your evidence and save the acknowledgement number.',
  });

  return (
    <div className="space-y-6">
      {/* Immediate Help Banner (no waiting timers) */}
      <section className="cyber-card-glow rounded-2xl p-5 md:p-6 border-red-500/40 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-red-300">
              <LifeBuoy className="w-4 h-4" />
              Recovery Centre · Immediate Action
            </div>
            <h2 className="text-xl md:text-2xl font-bold text-white">
              What happened? Select everything that applies:
            </h2>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => dialPhoneNumber('1930')}
              className="min-h-[48px] px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-sm inline-flex items-center gap-2"
            >
              <PhoneCall className="w-4 h-4" />
              Call 1930 Now
            </button>
            <a
              href="https://cybercrime.gov.in"
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[48px] px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-navy-950 font-bold text-sm inline-flex items-center gap-2"
            >
              <ExternalLink className="w-4 h-4" />
              cybercrime.gov.in
            </a>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {INCIDENT_TYPES.map((item) => {
            const active = has(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggle(item.id)}
                className={`p-3.5 rounded-xl border text-left flex items-center gap-3 text-sm font-medium transition ${
                  active
                    ? 'bg-cyan-500/15 border-cyan-400 text-white'
                    : 'bg-navy-950/80 border-slate-800 text-slate-300 hover:border-slate-600'
                }`}
              >
                {active ? (
                  <CheckSquare className="w-5 h-5 text-cyan-300 shrink-0" />
                ) : (
                  <Square className="w-5 h-5 text-slate-500 shrink-0" />
                )}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Tailored Recovery Steps */}
      <section className="space-y-3">
        <h3 className="text-lg font-bold text-white">Your Tailored Recovery Steps</h3>
        {steps.map((step, idx) => (
          <div
            key={step.title}
            className={`rounded-2xl p-4 border ${
              step.urgent
                ? 'bg-red-500/10 border-red-500/45'
                : 'cyber-card'
            }`}
          >
            <div className="flex items-center gap-2 mb-1">
              <span className="font-mono text-xs text-cyan-300 font-bold">STEP 0{idx + 1}</span>
              {step.urgent && (
                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-red-500/20 text-red-200">
                  Urgent
                </span>
              )}
            </div>
            <h4 className="text-base font-bold text-white">{step.title}</h4>
            <p className="text-xs text-slate-300 mt-1">{step.detail}</p>
          </div>
        ))}
      </section>

      {/* Recovery Scam Warning */}
      <div className="rounded-2xl bg-amber-500/10 border border-amber-500/40 p-4 flex items-start gap-3 text-xs text-amber-100">
        <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
        <div>
          <strong>Beware of Recovery Scams:</strong> Nobody on social media, Telegram, or phone can “hack back” or guarantee recovery of stolen funds for a fee. Only report through your official bank, <strong>1930</strong>, and <strong>cybercrime.gov.in</strong>.
        </div>
      </div>
    </div>
  );
}
