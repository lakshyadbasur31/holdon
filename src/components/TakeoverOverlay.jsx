import React, { useState } from 'react';
import { PhoneCall } from 'lucide-react';
import { useHoldOn } from '../context/HoldOnContext';

const CALLER_SCRIPT = 'I will verify this independently. I am ending this call.';

export default function TakeoverOverlay() {
  const { takeoverOpen, dismissTakeoverToAct, buildFamilyAlertText } = useHoldOn();
  const [copied, setCopied] = useState(false);

  if (!takeoverOpen) return null;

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
    const msg = encodeURIComponent(buildFamilyAlertText());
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
      className="takeover-root fixed inset-0 z-50 bg-[#C8201B] text-[#FFFFFF] overflow-y-auto flex flex-col items-center justify-center p-5 md:p-8"
    >
      <div className="w-full max-w-xl flex flex-col items-center text-center gap-6">
        <h1
          id="takeover-title"
          className="text-[48px] md:text-[64px] font-bold tracking-tight leading-none text-[#FFFFFF]"
        >
          HANG UP
        </h1>

        <p className="text-[22px] font-bold text-[#FFFFFF]">
          You do not have to decide right now. Pause and breathe.
        </p>

        {/* 4s breathing circle (outline SVG) */}
        <div className="flex flex-col items-center gap-2 my-1">
          <svg
            width="136"
            height="136"
            viewBox="0 0 136 136"
            className="takeover-breathe"
            aria-label="Four second breathing guide"
          >
            <circle
              cx="68"
              cy="68"
              r="58"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="4"
            />
          </svg>
          <span className="text-[18px] font-bold text-[#FFFFFF]">
            Breathe in 4 seconds, breathe out 4 seconds
          </span>
        </div>

        {/* Exact scripted line box */}
        <div className="w-full bg-[#14161A] text-[#F6F3EC] border-2 border-[#FFFFFF] rounded-[6px] p-4 text-left">
          <div className="text-[16px] font-bold uppercase tracking-wide mb-1">
            Say this to the caller:
          </div>
          <p className="text-[22px] font-bold leading-snug">“{CALLER_SCRIPT}”</p>
        </div>

        {/* Action Buttons (>= 64px tall) */}
        <div className="w-full grid grid-cols-1 gap-3">
          <button
            type="button"
            onClick={handleCopyScript}
            className="min-h-[64px] w-full px-5 bg-[#FFFFFF] text-[#14161A] border-2 border-[#FFFFFF] rounded-[6px] font-bold text-[20px] hover:bg-[#F6F3EC]"
          >
            {copied ? 'Copied: say this to the caller' : 'Copy "say this to the caller"'}
          </button>

          <button
            type="button"
            onClick={handleWhatsAppAlert}
            className="min-h-[64px] w-full px-5 bg-[#14161A] text-[#F6F3EC] border-2 border-[#FFFFFF] rounded-[6px] font-bold text-[20px] hover:bg-[#2A2E36]"
          >
            WhatsApp family alert
          </button>

          <a
            href="tel:1930"
            onClick={handleCall1930}
            className="min-h-[64px] w-full px-5 bg-[#14161A] text-[#F6F3EC] border-2 border-[#FFFFFF] rounded-[6px] font-bold text-[20px] inline-flex items-center justify-center gap-2 hover:bg-[#2A2E36]"
          >
            <PhoneCall className="w-5 h-5" strokeWidth={2} />
            Call 1930
          </a>

          <button
            type="button"
            onClick={dismissTakeoverToAct}
            className="min-h-[64px] w-full px-5 bg-transparent text-[#FFFFFF] border-2 border-[#FFFFFF] rounded-[6px] font-bold text-[20px] hover:bg-[#14161A]"
          >
            Not a scam? Dismiss
          </button>
        </div>
      </div>
    </div>
  );
}
