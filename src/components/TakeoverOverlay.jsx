import React, { useEffect, useState } from 'react';
import { Check, Copy, MessageSquare, PhoneCall } from 'lucide-react';
import { useHoldOn } from '../context/HoldOnContext';

const CALLER_SCRIPT = 'I will verify this independently. I am ending this call.';

export default function TakeoverOverlay() {
  const { takeoverOpen, dismissTakeoverToAct, buildFamilyAlertText } = useHoldOn();
  const [copied, setCopied] = useState(false);
  const [breathTick, setBreathTick] = useState(0); // 0..3 = inhale 4..1, 4..7 = exhale 4..1

  // Lock page-level body scrolling while takeover overlay is open
  useEffect(() => {
    if (!takeoverOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    setBreathTick(0);

    const interval = setInterval(() => {
      setBreathTick((prev) => (prev + 1) % 8);
    }, 1000);

    return () => {
      document.body.style.overflow = previousOverflow;
      clearInterval(interval);
    };
  }, [takeoverOpen]);

  if (!takeoverOpen) return null;

  const isInhale = breathTick < 4;
  const phaseCountdown = isInhale ? 4 - breathTick : 8 - breathTick;
  const phaseLabel = isInhale ? 'Breathe IN' : 'Breathe OUT';
  const phaseSubLabel = isInhale ? 'Inhale for 4s' : 'Exhale for 4s';

  const whatsappMessage = buildFamilyAlertText();

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(CALLER_SCRIPT);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(true);
    }
  };

  const handleWhatsAppAlert = () => {
    const msg = encodeURIComponent(whatsappMessage);
    window.open(`https://wa.me/?text=${msg}`, '_blank', 'noopener,noreferrer');
    dismissTakeoverToAct();
  };

  const handleCall1930 = () => {
    dismissTakeoverToAct();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="takeover-title"
      aria-describedby="takeover-subtitle"
      className="takeover-root fixed inset-0 z-50 w-screen h-[100dvh] bg-[#C8201B] text-[#FFFFFF] overflow-y-auto overscroll-contain flex items-start md:items-center justify-center p-4 sm:p-6 md:p-8"
    >
      <div className="w-full max-w-5xl my-auto flex flex-col gap-5 md:gap-6">
        {/* Top Dominant Heading + Short Reassuring Instruction */}
        <header className="text-center space-y-2 border-b-2 border-[#FFFFFF] pb-4">
          <h1
            id="takeover-title"
            className="text-[48px] sm:text-[56px] md:text-[64px] font-bold tracking-tight leading-none text-[#FFFFFF]"
          >
            HANG UP
          </h1>
          <p
            id="takeover-subtitle"
            className="text-[20px] sm:text-[22px] font-bold text-[#FFFFFF]"
          >
            You do not have to decide right now. Pause, breathe, and end the call.
          </p>
        </header>

        {/* Responsive 2-column grid on desktop, 1-column stack on mobile */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 md:gap-6 items-stretch">
          {/* Left Column: 4s Inhale / 4s Exhale Breathing Circle + Say This Box */}
          <div className="md:col-span-5 flex flex-col justify-between gap-4">
            <div className="bg-[#14161A] text-[#FFFFFF] border-2 border-[#FFFFFF] rounded-[6px] p-4 sm:p-5 flex flex-col items-center text-center gap-3">
              <div className="relative w-40 h-40 flex items-center justify-center">
                <svg
                  width="160"
                  height="160"
                  viewBox="0 0 160 160"
                  className="takeover-breathe"
                  aria-hidden="true"
                >
                  <circle
                    cx="80"
                    cy="80"
                    r="66"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="4"
                  />
                </svg>
                <div
                  aria-live="polite"
                  className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none px-2"
                >
                  <span className="text-[18px] font-bold text-[#FFFFFF] leading-tight">
                    {phaseLabel}
                  </span>
                  <span
                    data-testid="breath-countdown"
                    className="font-mono text-[36px] font-bold leading-none text-[#FFFFFF] mt-1"
                  >
                    {phaseCountdown}s
                  </span>
                </div>
              </div>
              <p className="text-[18px] font-bold text-[#F6F3EC]">
                {phaseSubLabel} · 4s inhale, 4s exhale
              </p>
            </div>

            <div className="bg-[#14161A] text-[#F6F3EC] border-2 border-[#FFFFFF] rounded-[6px] p-4 text-left flex-1 flex flex-col justify-center">
              <div className="text-[16px] font-bold uppercase tracking-wide text-[#F6F3EC] mb-1">
                Say this to the caller:
              </div>
              <p className="text-[20px] sm:text-[22px] font-bold leading-snug text-[#FFFFFF]">
                “{CALLER_SCRIPT}”
              </p>
            </div>
          </div>

          {/* Right Column: Safety Actions + WhatsApp Preview + Quiet Dismiss */}
          <div className="md:col-span-7 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <button
                type="button"
                onClick={handleCopyScript}
                aria-label="Copy sentence to say to the caller"
                className="min-h-[64px] w-full px-5 py-3 bg-[#FFFFFF] text-[#14161A] border-2 border-[#FFFFFF] rounded-[6px] font-bold text-[20px] inline-flex items-center justify-center gap-2.5 hover:bg-[#F6F3EC]"
              >
                {copied ? (
                  <>
                    <Check className="w-5 h-5 shrink-0" strokeWidth={2.5} />
                    Copied: say this to the caller
                  </>
                ) : (
                  <>
                    <Copy className="w-5 h-5 shrink-0" strokeWidth={2} />
                    Copy &ldquo;say this to the caller&rdquo;
                  </>
                )}
              </button>

              {/* Meaningful WhatsApp Alert Preview + Button */}
              <div className="bg-[#14161A] border-2 border-[#FFFFFF] rounded-[6px] p-4 space-y-3">
                <div>
                  <div className="text-[16px] font-bold uppercase tracking-wide text-[#F6F3EC] mb-1">
                    WhatsApp family alert message:
                  </div>
                  <p
                    data-testid="whatsapp-preview"
                    className="text-[18px] text-[#FFFFFF] leading-snug"
                  >
                    “{whatsappMessage}”
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleWhatsAppAlert}
                  aria-label="Send WhatsApp family alert message"
                  className="min-h-[64px] w-full px-5 py-3 bg-[#FFFFFF] text-[#14161A] border-2 border-[#FFFFFF] rounded-[6px] font-bold text-[20px] inline-flex items-center justify-center gap-2.5 hover:bg-[#F6F3EC]"
                >
                  <MessageSquare className="w-5 h-5 shrink-0" strokeWidth={2} />
                  WhatsApp family alert
                </button>
              </div>

              <a
                href="tel:1930"
                onClick={handleCall1930}
                aria-label="Call 1930 to report financial cyber fraud or money lost"
                className="min-h-[64px] w-full px-5 py-3 bg-[#14161A] text-[#F6F3EC] border-2 border-[#FFFFFF] rounded-[6px] font-bold text-[20px] inline-flex items-center justify-center gap-2.5 text-center hover:bg-[#2A2E36]"
              >
                <PhoneCall className="w-5 h-5 shrink-0" strokeWidth={2} />
                Call 1930 — Report financial cyber fraud or money lost
              </a>
            </div>

            {/* Secondary, less prominent Dismiss action to prevent accidental dismissal */}
            <div className="pt-3 border-t-2 border-[#FFFFFF] flex justify-center md:justify-end">
              <button
                type="button"
                onClick={dismissTakeoverToAct}
                aria-label="Not a scam? Dismiss warning and go to Act"
                className="min-h-[48px] px-4 py-2 bg-transparent text-[#FFFFFF] border-2 border-[#FFFFFF] rounded-[6px] font-bold text-[18px] underline underline-offset-4 hover:bg-[#14161A]"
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
