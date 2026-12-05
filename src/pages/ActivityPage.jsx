import React, { useState } from 'react';
import { BarChart3, Check, Copy, Download, FileText, Printer, Share2, Trash2 } from 'lucide-react';
import { useHoldOn } from '../context/HoldOnContext';
import { exportReceiptViaAndroidPrint, shareTextExternally } from '../services/nativeBridge';

export default function ActivityPage() {
  const {
    activityStats,
    resetActivityStats,
    lastReceipt,
    updateReceiptCallerNumber,
    receiptNotes,
    setReceiptNotes,
    startDemoCall,
  } = useHoldOn();
  const [copied, setCopied] = useState(false);

  const buildReceiptText = () => {
    if (!lastReceipt) return '';
    return [
      'HOLDON LIVE — USER-GENERATED SAFETY SUMMARY (Not an official forensic report)',
      '------------------------------------------------------------',
      `Date & time: ${lastReceipt.dateTime}`,
      `Duration: ${lastReceipt.durationSeconds}s (${lastReceipt.source})`,
      `Caller number: ${lastReceipt.callerNumber}`,
      `Caller classification: ${lastReceipt.callerClassification}`,
      `Reputation evidence: ${lastReceipt.callerEvidence.join(' | ')}`,
      `Conversation risk score: ${lastReceipt.conversationRiskScore.toFixed(1)}/10 (Peak: ${lastReceipt.pressurePeak.toFixed(1)}/10)`,
      `Pattern: ${lastReceipt.scamType}`,
      `Highest playbook stage: ${lastReceipt.highestStep}`,
      `Tactics detected: ${lastReceipt.tacticsDetected.join(', ') || 'None'}`,
      'Suspicious phrases:',
      ...(lastReceipt.suspiciousPhrases.length
        ? lastReceipt.suspiciousPhrases.map((p, i) => `  ${i + 1}. "${p.phrase}" (${p.tactic})`)
        : ['  None recorded']),
      `User notes: ${receiptNotes || 'None'}`,
      '------------------------------------------------------------',
      'Recommended next steps: Call 1930 (India Cybercrime) or report at cybercrime.gov.in.',
    ].join('\n');
  };

  const handleCopy = async () => {
    const txt = buildReceiptText();
    if (!txt) return;
    try {
      await navigator.clipboard.writeText(txt);
    } catch {
      // Ignore
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadTxt = () => {
    const txt = buildReceiptText();
    if (!txt) return;
    const blob = new Blob([txt], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `holdon-receipt-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Personal Security Dashboard — Genuine user metrics only */}
      <section data-no-print="true" className="cyber-card rounded-2xl p-5 md:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-cyan-300 text-xs font-bold uppercase tracking-wider">
            <BarChart3 className="w-4 h-4" />
            Personal Security Dashboard
          </div>
          <div className="flex items-center gap-3">
            <span className="text-[11px] text-slate-400">Real usage metrics only</span>
            <button
              type="button"
              onClick={resetActivityStats}
              className="text-[11px] text-slate-400 hover:text-white inline-flex items-center gap-1 underline"
            >
              <Trash2 className="w-3 h-3" />
              Reset Stats
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {[
            { label: 'Calls Checked', val: activityStats.callsChecked },
            { label: 'Suspicious Callers', val: activityStats.suspiciousCallers },
            { label: 'High-Risk Calls', val: activityStats.highRiskConversations },
            { label: 'Messages Checked', val: activityStats.messagesAnalysed },
            { label: 'Links Checked', val: activityStats.linksChecked },
            { label: 'Interventions', val: activityStats.interventionsTriggered },
            {
              label: 'Best Practice',
              val: activityStats.bestPracticeScore !== null ? `${activityStats.bestPracticeScore}/100` : '--',
            },
          ].map((stat) => (
            <div key={stat.label} className="rounded-xl bg-navy-950 border border-slate-800 p-3">
              <div className="font-mono text-xl font-bold text-white">{stat.val}</div>
              <div className="text-[11px] text-slate-400 mt-0.5">{stat.label}</div>
            </div>
          ))}
        </div>

        {activityStats.recentActivity?.length > 0 && (
          <div className="space-y-1.5 pt-2 border-t border-slate-800">
            <div className="text-xs font-bold text-slate-400 uppercase">Recent Activity</div>
            <div className="space-y-1 max-h-36 overflow-y-auto text-xs text-slate-300">
              {activityStats.recentActivity.map((act) => (
                <div key={act.id} className="flex justify-between gap-2">
                  <span>• {act.label}</span>
                  <span className="font-mono text-slate-500 shrink-0">
                    {new Date(act.timestamp).toLocaleTimeString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Better Scam Receipt */}
      {!lastReceipt ? (
        <section className="cyber-card rounded-2xl p-6 space-y-3">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <FileText className="w-5 h-5 text-cyan-300" />
            Scam Receipt (In-Memory Safety Summary)
          </h2>
          <p className="text-sm text-slate-300">
            No call monitored in this session yet. Start speakerphone monitoring or run the Demo Call to generate a printable/PDF receipt.
          </p>
          <button
            type="button"
            onClick={startDemoCall}
            className="px-5 py-2.5 rounded-xl bg-cyan-500 text-navy-950 font-bold text-sm"
          >
            Run Demo Call
          </button>
        </section>
      ) : (
        <article data-print-receipt="true" className="cyber-card-glow rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-700 pb-4">
            <div>
              <h2 className="text-xl font-bold text-white">HOLDON LIVE — SCAM RECEIPT</h2>
              <p className="text-xs text-amber-300 font-semibold mt-0.5">
                User-generated safety summary — not an official forensic report. Kept in memory only.
              </p>
            </div>
            <span className="font-mono text-xs text-slate-300">{lastReceipt.dateTime}</span>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-navy-950 border border-slate-800 p-3 space-y-1.5">
              <dt className="text-xs text-slate-400">Caller Number & Classification</dt>
              <dd className="font-mono font-bold text-white">
                {lastReceipt.callerNumber} · {lastReceipt.callerClassification}
              </dd>
              <input
                data-no-print="true"
                type="tel"
                value={lastReceipt.callerNumber === 'Not entered' ? '' : lastReceipt.callerNumber}
                onChange={(e) => updateReceiptCallerNumber(e.target.value)}
                placeholder="Edit or enter caller number (optional)"
                className="w-full rounded-lg bg-navy-900 border border-slate-700 px-2.5 py-1.5 text-xs text-white font-mono"
              />
            </div>
            <div className="rounded-xl bg-navy-950 border border-slate-800 p-3">
              <dt className="text-xs text-slate-400">Conversation Risk & Duration</dt>
              <dd className="font-mono font-bold text-white mt-0.5">
                {lastReceipt.conversationRiskScore.toFixed(1)}/10 (Peak {lastReceipt.pressurePeak.toFixed(1)}/10) · {lastReceipt.durationSeconds}s
              </dd>
            </div>
            <div className="rounded-xl bg-navy-950 border border-slate-800 p-3">
              <dt className="text-xs text-slate-400">Detected Tactics & Stage</dt>
              <dd className="font-semibold text-white mt-0.5">
                {lastReceipt.tacticsDetected.join(', ') || 'None'} (Stage: {lastReceipt.highestStep})
              </dd>
            </div>
            <div className="rounded-xl bg-navy-950 border border-slate-800 p-3">
              <dt className="text-xs text-slate-400">Reputation Evidence</dt>
              <dd className="text-xs text-slate-200 mt-0.5">{lastReceipt.callerEvidence.join(' ')}</dd>
            </div>
          </dl>

          {lastReceipt.suspiciousPhrases.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-bold text-white">Suspicious Phrases & Timeline</h3>
              <ul className="space-y-1.5 text-xs font-mono text-slate-200">
                {lastReceipt.suspiciousPhrases.map((p, i) => (
                  <li key={i} className="border-l-2 border-cyan-400 pl-3">
                    [{p.tactic}] “{p.phrase}”
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="receipt-notes" className="block text-xs font-semibold text-slate-400">
              Optional User Notes (included in copy/print/export)
            </label>
            <textarea
              id="receipt-notes"
              rows={2}
              value={receiptNotes}
              onChange={(e) => setReceiptNotes(e.target.value)}
              placeholder="Add any context such as bank reference or app name..."
              className="w-full rounded-xl bg-navy-950 border border-slate-700 p-3 text-sm text-white"
            />
          </div>

          <div data-no-print="true" className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleCopy}
              className="min-h-[48px] px-4 py-2 rounded-xl bg-cyan-500 text-navy-950 font-bold text-sm inline-flex items-center gap-2"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? 'Copied' : 'Copy as Text'}
            </button>
            <button
              type="button"
              onClick={() => exportReceiptViaAndroidPrint(`HoldOn-Receipt-${lastReceipt.id}`)}
              className="min-h-[48px] px-4 py-2 rounded-xl bg-navy-800 border border-slate-700 text-white font-semibold text-sm inline-flex items-center gap-2"
            >
              <Printer className="w-4 h-4" />
              Print / Export PDF
            </button>
            <button
              type="button"
              onClick={handleDownloadTxt}
              className="min-h-[48px] px-4 py-2 rounded-xl bg-navy-800 border border-slate-700 text-white font-semibold text-sm inline-flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              Download (.txt)
            </button>
            <button
              type="button"
              onClick={() => shareTextExternally('HoldOn Live Scam Receipt', buildReceiptText())}
              className="min-h-[48px] px-4 py-2 rounded-xl bg-navy-800 border border-slate-700 text-white font-semibold text-sm inline-flex items-center gap-2"
            >
              <Share2 className="w-4 h-4" />
              Share with Trusted Contact
            </button>
          </div>
        </article>
      )}
    </div>
  );
}
