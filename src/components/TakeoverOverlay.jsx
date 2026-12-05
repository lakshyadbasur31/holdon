import React, { useEffect, useState } from 'react';
import { Check, Copy, ExternalLink, LifeBuoy, MessageSquare, PhoneCall, ShieldAlert } from 'lucide-react';
import { NAV_PAGES, useHoldOn } from '../context/HoldOnContext';
import { dialPhoneNumber, isAndroidNative } from '../services/nativeBridge';

const CALLER_SCRIPT = 'I will verify this independently. I am ending this call.';

export default function TakeoverOverlay() {
  const {
    takeoverOpen,
    conversationAnalysis,
    agenticDecision,
    dismissTakeoverToRecoveryOrCircle,
    buildFamilyAlertText,
  } = useHoldOn();

  const [copied, setCopied] = useState(false);
  const [breathTick, setBreathTick] = useState(0);

  useEffect(() => {
    if (!takeoverOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    setBreathTick(0);
    const id = setInterval(() => setBreathTick((t) => (t + 1) % 8), 1000);
    return () => {
      document.body.style.overflow = prevOverflow;
      clearInterval(id);
    };
  }, [takeoverOpen]);

  if (!takeoverOpen) return null;

  const isInhale = breathTick < 4;
  const countdown = isInhale ? 4 - breathTick : 8 - breathTick;
  const phaseLabel = isInhale ? 'Breathe IN' : 'Breathe OUT';
  const whatsappText = buildFamilyAlertText();
  const topPhrases = (conversationAnalysis?.evidence || []).slice(-3);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(CALLER_SCRIPT);
    } catch {
      // Ignore
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleWhatsApp = () => {
    const encoded = encodeURIComponent(whatsappText);
    window.open(`https://wa.me/?text=${encoded}`, '_blank', 'noopener,noreferrer');
    dismissTakeoverToRecoveryOrCircle(NAV_PAGES.TRUSTED_CIRCLE);
  };

  const handleCall1930 = (e) => {
    if (isAndroidNative()) {
      e.preventDefault();
      dialPhoneNumber('1930');
    }
    dismissTakeoverToRecoveryOrCircle(NAV_PAGES.RECOVERY);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="takeover-heading"
      className="takeover-root fixed inset-0 z-50 w-screen h-[100dvh] bg-[#991B1B] text-white overflow-y-auto overscroll-contain flex items-start md:items-center justify-center p-4 sm:p-6 md:p-8"
    >
      <div className="w-full max-w-5xl my-auto space-y-5">
        <header className="text-center border-b border-red-300/40 pb-4 space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-black/30 border border-white/30 text-xs font-bold uppercase tracking-wider">
            <ShieldAlert className="w-4 h-4" />
            Critical Fraud Intervention
          </div>
          <h1 id="takeover-heading" className="text-5xl sm:text-6xl font-extrabold tracking-tight leading-none">
            HANG UP
          </h1>
          <p className="text-lg sm:text-xl font-semibold text-red-50">
            You do not have to decide right now. Pause, breathe, and end the call.
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          <div className="md:col-span-5 space-y-4">
            <div className="rounded-2xl bg-[#070D1C] border border-white/25 p-5 flex flex-col items-center text-center gap-3">
              <div className="relative w-36 h-36 flex items-center justify-center">
                <svg width="144" height="144" viewBox="0 0 144 144" className="takeover-breathe" aria-hidden="true">
                  <circle cx="72" cy="72" r="60" fill="none" stroke="#22D3EE" strokeWidth="4" />
                </svg>
                <div aria-live="polite" className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-sm font-bold text-cyan-300">{phaseLabel}</span>
                  <span className="font-mono text-3xl font-bold text-white">{countdown}s</span>
                </div>
              </div>
              <p className="text-xs text-slate-300">4s inhale · 4s exhale</p>
            </div>

            <div className="rounded-2xl bg-[#070D1C] border border-white/25 p-4 space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
                Why This Warning Triggered ({conversationAnalysis.risk_score.toFixed(1)}/10)
              </div>
              <p className="text-sm text-slate-100">{agenticDecision.guidance}</p>
              <p className="text-xs text-cyan-200">
                <strong>Independent verification:</strong> Hang up first. Wait until the line disconnects. Dial the official number on your bank card or call 112 / 1930 yourself.
              </p>
              {topPhrases.length > 0 && (
                <ul className="pt-2 border-t border-slate-800 space-y-1 text-xs text-red-200">
                  {topPhrases.map((p) => (
                    <li key={p.id}>• “{p.phrase}” ({p.tacticLabel})</li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="md:col-span-7 space-y-3">
            <div className="rounded-2xl bg-[#070D1C] border border-white/25 p-4 space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                Say this to the caller:
              </div>
              <p className="text-lg font-bold text-white">“{CALLER_SCRIPT}”</p>
              <button
                type="button"
                onClick={handleCopy}
                className="min-h-[52px] w-full px-4 py-2.5 rounded-xl bg-white text-slate-950 font-bold text-sm inline-flex items-center justify-center gap-2 hover:bg-slate-100"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Copied: say this to the caller' : 'Copy "say this to the caller"'}
              </button>
            </div>

            <div className="rounded-2xl bg-[#070D1C] border border-white/25 p-4 space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-teal-300">
                WhatsApp Family Alert Message:
              </div>
              <p className="text-xs text-slate-200">“{whatsappText}”</p>
              <button
                type="button"
                onClick={handleWhatsApp}
                className="min-h-[52px] w-full px-4 py-2.5 rounded-xl bg-teal-400 text-slate-950 font-bold text-sm inline-flex items-center justify-center gap-2 hover:bg-teal-300"
              >
                <MessageSquare className="w-4 h-4" />
                Send WhatsApp Family Alert
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <a
                href="tel:1930"
                onClick={handleCall1930}
                className="min-h-[56px] px-4 py-3 rounded-xl bg-[#070D1C] border-2 border-white text-white font-bold text-sm inline-flex items-center justify-center gap-2 text-center hover:bg-slate-900"
              >
                <PhoneCall className="w-4 h-4 shrink-0" />
                Call 1930 — Report financial cyber fraud or money lost
              </a>

              <a
                href="https://cybercrime.gov.in"
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[56px] px-4 py-3 rounded-xl bg-[#070D1C] border border-white/40 text-white font-bold text-sm inline-flex items-center justify-center gap-2 text-center hover:bg-slate-900"
              >
                <ExternalLink className="w-4 h-4 shrink-0" />
                Report at cybercrime.gov.in
              </a>
            </div>

            <div className="pt-2 border-t border-white/30 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => dismissTakeoverToRecoveryOrCircle(NAV_PAGES.RECOVERY)}
                className="min-h-[48px] px-3 py-2 rounded-xl bg-black/30 hover:bg-black/50 text-xs font-semibold text-amber-200 inline-flex items-center gap-1.5"
              >
                <LifeBuoy className="w-4 h-4" />
                Already paid or shared OTP? Open Recovery
              </button>

              <button
                type="button"
                onClick={() => dismissTakeoverToRecoveryOrCircle(NAV_PAGES.TRUSTED_CIRCLE)}
                className="min-h-[48px] px-3 py-2 rounded-xl border border-white/50 text-xs font-semibold text-white/90 underline underline-offset-4 hover:bg-black/30"
              >
                Not a scam? Dismiss
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
