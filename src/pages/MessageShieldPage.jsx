import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  LifeBuoy,
  Link2,
  MessageSquareWarning,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { analyzeMessage } from '../engine/messageShieldEngine';
import { sanitizeForAI } from '../engine/detectionEngine';
import { requestMessageAnalysis } from '../services/api';
import { NAV_PAGES, useHoldOn } from '../context/HoldOnContext';

const SAMPLE_MESSAGES = [
  {
    label: 'Fake KYC Block SMS',
    text: 'Dear Customer, your SBI KYC has expired and your account will be blocked tonight. Update PAN & OTP immediately at http://sbi-kyc-update-verify.xyz',
  },
  {
    label: 'Fake Courier Parcel',
    text: 'FedEx Notice: Your parcel is held at Mumbai customs. Pay Rs 199 redelivery fee and click bit.ly/customs-clear-now',
  },
  {
    label: 'Hinglish Scam SMS',
    text: 'Aapka account block ho jayega. Abhi OTP bataiye ya http://bit.ly/kyc-fast par update karein.',
  },
  {
    label: 'Legitimate Bank Alert (Control)',
    text: 'Alert: Rs. 1,250 debited from A/c XX4321. Do not share this OTP 482910 with anyone. If not done by you, call official bank helpline.',
  },
];

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export default function MessageShieldPage() {
  const {
    sharedMessageInput,
    setSharedMessageInput,
    setSharedUrlInput,
    setActivePage,
    prefs,
    backendStatus,
    recordStatEvent,
  } = useHoldOn();

  const [text, setText] = useState(sharedMessageInput || '');
  const [result, setResult] = useState(null);
  const [aiContext, setAiContext] = useState(null);
  const [validationMsg, setValidationMsg] = useState('');
  const [copiedReport, setCopiedReport] = useState(false);

  const handleAnalyze = async (raw = text) => {
    const clean = raw.trim();
    if (!clean) {
      setValidationMsg('Paste or pick a sample SMS/message first.');
      return;
    }
    setValidationMsg('');
    const res = analyzeMessage(clean);
    setResult(res);
    setAiContext(null);

    recordStatEvent(
      (prev) => ({ ...prev, messagesAnalysed: prev.messagesAnalysed + 1 }),
      { type: 'sms_check', label: `Message checked (${res.riskLevel})` }
    );

    if (prefs.optionalAiEnabled && backendStatus.geminiConfigured) {
      const ai = await requestMessageAnalysis({
        messageText: sanitizeForAI(clean),
        localCategories: res.categories,
        localScore: res.riskScore,
      });
      if (ai?.available) setAiContext(ai);
    }
  };

  useEffect(() => {
    if (sharedMessageInput) {
      setText(sharedMessageInput);
      const res = analyzeMessage(sharedMessageInput);
      setResult(res);
      setSharedMessageInput('');
    }
  }, [sharedMessageInput, setSharedMessageInput]);

  const renderInlineHighlighted = (rawText, highlights) => {
    const terms = [...new Set((highlights || []).map((h) => h.matchedText).filter(Boolean))];
    if (terms.length === 0) return rawText;
    const regex = new RegExp(`(${terms.map(escapeRegExp).join('|')})`, 'gi');
    return rawText.split(regex).map((part, idx) => {
      const hit = terms.some((t) => t.toLowerCase() === part.toLowerCase());
      return hit ? (
        <mark key={idx} className="bg-amber-500/25 text-amber-100 px-1 rounded underline decoration-2">
          {part}
        </mark>
      ) : (
        <React.Fragment key={idx}>{part}</React.Fragment>
      );
    });
  };

  return (
    <div className="space-y-6">
      <div className="cyber-card rounded-2xl p-5 md:p-6 space-y-3">
        <div className="flex items-center gap-2 text-cyan-300 text-xs font-bold uppercase tracking-wider">
          <MessageSquareWarning className="w-4 h-4" />
          Scam Shield · SMS & Message Protection
        </div>
        <h2 className="text-xl font-bold text-white">Analyse Suspicious SMS or Chat Messages</h2>
        <p className="text-xs text-slate-400">
          HoldOn Live never reads your private WhatsApp chats or SMS inbox unless you explicitly paste or share a message here.
        </p>

        <div className="flex flex-wrap gap-2 pt-1">
          {SAMPLE_MESSAGES.map((s) => (
            <button
              key={s.label}
              type="button"
              onClick={() => {
                setText(s.text);
                handleAnalyze(s.text);
              }}
              className="px-3 py-1.5 rounded-xl bg-navy-950 hover:bg-navy-800 border border-slate-700 text-xs text-slate-200 font-medium"
            >
              {s.label}
            </button>
          ))}
        </div>

        <textarea
          rows={4}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste a suspicious SMS, bank alert, delivery message, job offer, or payment request..."
          className="w-full rounded-xl bg-navy-950 border border-slate-700 p-3.5 text-sm text-white placeholder:text-slate-500"
        />

        {validationMsg && <p className="text-xs text-amber-300">{validationMsg}</p>}

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => handleAnalyze(text)}
            className="min-h-[48px] px-6 py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-teal-400 text-navy-950 font-bold text-sm"
          >
            Analyse Message
          </button>
          <button
            type="button"
            onClick={() => {
              setText('');
              setResult(null);
              setAiContext(null);
              setValidationMsg('');
            }}
            className="min-h-[48px] px-4 py-2.5 rounded-xl bg-navy-800 border border-slate-700 text-slate-200 text-sm inline-flex items-center gap-1.5"
          >
            <Trash2 className="w-4 h-4" />
            Clear
          </button>
        </div>
      </div>

      {result && (
        <div className="cyber-card-glow rounded-2xl p-5 md:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs text-slate-400 uppercase font-semibold">Explainable Message Risk</div>
              <div className="font-mono text-2xl font-bold text-white">
                {result.riskScore.toFixed(1)} / 10 · {result.riskLevel}
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {result.categories.map((cat) => (
                <span
                  key={cat}
                  className="px-3 py-1 rounded-full text-xs font-bold bg-amber-500/15 text-amber-200 border border-amber-500/35"
                >
                  {cat}
                </span>
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-navy-950 border border-slate-800 p-3.5 text-sm text-slate-100 leading-relaxed">
            {renderInlineHighlighted(text, result.highlights)}
          </div>

          <div
            className={`rounded-xl p-4 border text-sm font-medium ${
              result.riskLevel === 'CRITICAL' || result.riskLevel === 'HIGH'
                ? 'bg-red-500/15 border-red-500/45 text-red-100'
                : result.isLikelyLegitWarning
                ? 'bg-teal-500/15 border-teal-500/40 text-teal-100'
                : 'bg-navy-950 border-slate-800 text-slate-200'
            }`}
          >
            {result.recommendedAction}
          </div>

          {aiContext && (
            <div className="rounded-xl bg-cyan-500/10 border border-cyan-500/35 p-3.5 text-xs text-cyan-100 space-y-1">
              <div className="font-bold inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                Gemini Context
              </div>
              <p>{aiContext.summary}</p>
            </div>
          )}

          {result.highlights.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-bold text-white">Highlighted Signals</h3>
              {result.highlights.map((h) => (
                <div key={h.id} className="rounded-xl bg-navy-950 border border-slate-800 p-3 text-xs space-y-1">
                  <div className="font-bold text-amber-300">
                    Matched: “{h.matchedText}” ({h.category})
                  </div>
                  <p className="text-slate-300">{h.explanation}</p>
                </div>
              ))}
            </div>
          )}

          {result.urls.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-bold text-white">Links Found Inside Message</h3>
              <div className="flex flex-wrap gap-2">
                {result.urls.map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => {
                      setSharedUrlInput(u);
                      setActivePage(NAV_PAGES.LINK_SCANNER);
                    }}
                    className="px-3 py-2 rounded-xl bg-navy-800 hover:bg-navy-700 border border-cyan-500/40 text-cyan-200 text-xs font-mono inline-flex items-center gap-1.5"
                  >
                    <Link2 className="w-3.5 h-3.5" />
                    Inspect {u}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => {
                const summary = `HoldOn Live SMS Check (${result.riskLevel} ${result.riskScore}/10): ${result.categories.join(', ')}. ${result.recommendedAction}`;
                navigator.clipboard?.writeText(summary).catch(() => {});
                setCopiedReport(true);
                setTimeout(() => setCopiedReport(false), 2000);
              }}
              className="px-4 py-2 rounded-xl bg-navy-800 border border-slate-700 text-xs font-semibold text-white inline-flex items-center gap-1.5"
            >
              {copiedReport ? <Check className="w-3.5 h-3.5 text-teal-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedReport ? 'Summary Copied' : 'Copy Summary'}
            </button>
            {(result.riskLevel === 'HIGH' || result.riskLevel === 'CRITICAL') && (
              <button
                type="button"
                onClick={() => setActivePage(NAV_PAGES.RECOVERY)}
                className="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                <LifeBuoy className="w-3.5 h-3.5" />
                Clicked Link or Replied? Open Recovery
              </button>
            )}
          </div>

          {result.reportGuidance?.length > 0 && (
            <div className="rounded-xl bg-navy-950/80 border border-slate-800 p-4 space-y-1.5 text-xs text-slate-300">
              <div className="font-bold text-white flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-teal-300" />
                Report & Block Guidance
              </div>
              {result.reportGuidance.map((g, i) => (
                <p key={i}>• {g}</p>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
