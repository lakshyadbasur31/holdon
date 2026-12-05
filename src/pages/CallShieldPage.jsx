import React, { useState } from 'react';
import {
  AlertOctagon,
  Ban,
  BrainCircuit,
  CheckCircle2,
  Clock3,
  Flag,
  Mic,
  Pause,
  PhoneCall,
  Play,
  RotateCcw,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import PressureRing from '../components/PressureRing';
import PlaybookTracker from '../components/PlaybookTracker';
import TacticDetectors from '../components/TacticDetectors';
import { CALLER_CLASSIFICATIONS } from '../engine/callerReputationEngine';
import { INTERVENTION_LEVELS } from '../engine/agenticDecisionEngine';
import { NAV_PAGES, useHoldOn } from '../context/HoldOnContext';

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export default function CallShieldPage() {
  const {
    activeCallerReport,
    checkPhoneNumber,
    blocklist,
    addToBlocklist,
    removeFromBlocklist,
    addToAllowlist,
    reportSuspiciousNumber,
    correctCallerClassification,
    numberHistory,
    monitoringSource,
    isMonitoringActive,
    isPaused,
    segments,
    interimTranscript,
    conversationAnalysis,
    agenticDecision,
    aiNextMove,
    speechNotice,
    demoIndex,
    demoTotal,
    startSpeakerphoneMonitoring,
    togglePauseMonitoring,
    analyzeTranscriptText,
    startDemoCall,
    resetSession,
    triggerManualTakeover,
    setActivePage,
  } = useHoldOn();

  const [lookupInput, setLookupInput] = useState('');
  const [pasteText, setPasteText] = useState('');
  const [inspectedEvidence, setInspectedEvidence] = useState(null);
  const [callerTab, setCallerTab] = useState('reputation'); // 'reputation' | 'history' | 'lists'

  const handleLookup = (e) => {
    e.preventDefault();
    if (!lookupInput.trim()) return;
    checkPhoneNumber(lookupInput.trim(), { isIncomingCall: false });
  };

  const handlePasteAnalyze = (e) => {
    e.preventDefault();
    if (!pasteText.trim()) return;
    analyzeTranscriptText(pasteText);
    setPasteText('');
  };

  const renderHighlightedSegment = (segText, segIdx) => {
    const segEvs = conversationAnalysis.evidence.filter((ev) => ev.segmentIndex === segIdx + 1);
    if (segEvs.length === 0) return segText;

    const terms = [...new Set(segEvs.map((e) => e.matchedText).filter(Boolean))];
    if (terms.length === 0) return segText;

    const regex = new RegExp(`(${terms.map(escapeRegExp).join('|')})`, 'gi');
    const parts = segText.split(regex);

    return parts.map((part, idx) => {
      const matchedEv = segEvs.find((e) => e.matchedText.toLowerCase() === part.toLowerCase());
      if (!matchedEv) return <React.Fragment key={idx}>{part}</React.Fragment>;

      const isCritical = matchedEv.tactic === 'money' || matchedEv.tactic === 'personal_data' || matchedEv.tactic === 'threats';
      return (
        <button
          key={idx}
          type="button"
          onClick={() => setInspectedEvidence(matchedEv)}
          className={`inline px-1.5 py-0.5 rounded font-bold underline decoration-2 underline-offset-4 mx-0.5 ${
            isCritical
              ? 'bg-red-500/20 text-red-200 hover:bg-red-500/35'
              : 'bg-amber-500/20 text-amber-200 hover:bg-amber-500/35'
          }`}
          title="Tap to inspect why this phrase is suspicious"
        >
          {part}
        </button>
      );
    });
  };

  const callerBadgeColor =
    activeCallerReport?.classification === CALLER_CLASSIFICATIONS.HIGH_RISK_NUMBER
      ? 'bg-red-500/20 text-red-200 border-red-500/50'
      : activeCallerReport?.classification === CALLER_CLASSIFICATIONS.POTENTIALLY_SUSPICIOUS
      ? 'bg-amber-500/20 text-amber-200 border-amber-500/45'
      : activeCallerReport?.classification === CALLER_CLASSIFICATIONS.KNOWN_CONTACT ||
        activeCallerReport?.classification === CALLER_CLASSIFICATIONS.VERIFIED_BUSINESS
      ? 'bg-teal-500/20 text-teal-200 border-teal-500/45'
      : 'bg-slate-800 text-slate-200 border-slate-700';

  const agenticBannerStyle =
    agenticDecision.level === INTERVENTION_LEVELS.CRITICAL
      ? 'bg-red-500/15 border-red-500/60 text-red-100'
      : agenticDecision.level === INTERVENTION_LEVELS.HIGH
      ? 'bg-amber-500/15 border-amber-500/60 text-amber-100'
      : agenticDecision.level === INTERVENTION_LEVELS.MEDIUM
      ? 'bg-amber-500/10 border-amber-500/40 text-amber-50'
      : 'bg-cyan-500/10 border-cyan-500/30 text-slate-100';

  return (
    <div className="space-y-6">
      {/* SCORE A: CALLER REPUTATION INTELLIGENCE */}
      <section className="cyber-card rounded-2xl p-5 md:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
              Score A · Independent Caller Intelligence
            </p>
            <h2 className="text-xl font-bold text-white">Caller Reputation & Number Check</h2>
          </div>

          <div className="flex gap-1.5">
            {[
              { id: 'reputation', label: 'Caller Check' },
              { id: 'history', label: `History (${numberHistory.length})` },
              { id: 'lists', label: `Block/Allow (${blocklist.length})` },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setCallerTab(t.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${
                  callerTab === t.id
                    ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                    : 'bg-navy-950 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {callerTab === 'reputation' && (
          <div className="space-y-4">
            <form onSubmit={handleLookup} className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="tel"
                value={lookupInput}
                onChange={(e) => setLookupInput(e.target.value)}
                placeholder="Search any phone number manually..."
                aria-label="Search phone number"
                className="flex-1 min-h-[48px] rounded-xl bg-navy-950 border border-slate-700 px-3.5 text-sm text-white"
              />
              <button
                type="submit"
                className="min-h-[48px] px-5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-navy-950 font-bold text-sm inline-flex items-center justify-center gap-2"
              >
                <Search className="w-4 h-4" />
                Check Number
              </button>
            </form>

            {activeCallerReport ? (
              <div className="rounded-2xl bg-navy-950/90 border border-slate-800 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-mono text-lg font-bold text-white">
                      {activeCallerReport.normalizedNumber || 'No Number'}
                    </div>
                    <div className="text-xs text-slate-400">
                      Reputation Score A: <span className="font-mono text-cyan-300 font-bold">{activeCallerReport.reputationScore}/100</span> · Confidence: {activeCallerReport.confidence}
                    </div>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-bold border ${callerBadgeColor}`}>
                    {activeCallerReport.classification}
                  </span>
                </div>

                <div className="space-y-1">
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Supporting Evidence
                  </div>
                  <ul className="space-y-1 text-xs text-slate-200">
                    {activeCallerReport.evidence.map((ev, i) => (
                      <li key={i}>• {ev}</li>
                    ))}
                  </ul>
                </div>

                <div className="text-xs text-amber-200 bg-amber-500/10 border border-amber-500/30 rounded-xl p-2.5">
                  {activeCallerReport.spoofingNote} (Data: {activeCallerReport.dataAvailability} · Checked: {new Date(activeCallerReport.checkedAt).toLocaleTimeString()})
                </div>

                {activeCallerReport.normalizedNumber && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => addToBlocklist(activeCallerReport.normalizedNumber, 'Blocked from Call Shield')}
                      className="px-3 py-2 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/40 text-red-200 text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <Ban className="w-3.5 h-3.5" />
                      Blocklist
                    </button>
                    <button
                      type="button"
                      onClick={() => addToAllowlist(activeCallerReport.normalizedNumber, 'Trusted Number')}
                      className="px-3 py-2 rounded-xl bg-teal-500/15 hover:bg-teal-500/25 border border-teal-500/40 text-teal-200 text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Allowlist
                    </button>
                    <button
                      type="button"
                      onClick={() => reportSuspiciousNumber(activeCallerReport.normalizedNumber)}
                      className="px-3 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-200 text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <Flag className="w-3.5 h-3.5" />
                      Report Suspicious
                    </button>

                    <select
                      aria-label="Correct caller classification"
                      value=""
                      onChange={(e) => {
                        if (e.target.value) {
                          correctCallerClassification(activeCallerReport.normalizedNumber, e.target.value);
                        }
                      }}
                      className="px-3 py-2 rounded-xl bg-navy-900 border border-slate-700 text-xs text-slate-200"
                    >
                      <option value="">Correct classification...</option>
                      {Object.values(CALLER_CLASSIFICATIONS).map((cls) => (
                        <option key={cls} value={cls}>
                          Mark as {cls}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-slate-400">
                Caller Reputation (Score A) is completely separate from Conversation Risk (Score B): a saved number can still be spoofed, and an unknown number is never assumed to be a scam without evidence.
              </p>
            )}
          </div>
        )}

        {callerTab === 'history' && (
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {numberHistory.length === 0 ? (
              <p className="text-xs text-slate-400">No numbers checked yet.</p>
            ) : (
              numberHistory.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-navy-950 border border-slate-800 px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <span className="font-mono font-bold text-white">{item.number}</span>
                    <span className="text-slate-400 ml-2">{new Date(item.checkedAt).toLocaleString()}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      checkPhoneNumber(item.number, { isIncomingCall: false });
                      setCallerTab('reputation');
                    }}
                    className="text-cyan-300 font-semibold hover:underline"
                  >
                    {item.classification}
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {callerTab === 'lists' && (
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {blocklist.length === 0 ? (
              <p className="text-xs text-slate-400">Your personal blocklist is empty.</p>
            ) : (
              blocklist.map((b) => (
                <div
                  key={b.phone}
                  className="flex items-center justify-between rounded-xl bg-navy-950 border border-slate-800 px-3.5 py-2.5 text-xs"
                >
                  <span className="font-mono text-red-200">{b.phone} — {b.note}</span>
                  <button
                    type="button"
                    onClick={() => removeFromBlocklist(b.phone)}
                    className="text-slate-400 hover:text-white underline"
                  >
                    Remove
                  </button>
                </div>
              ))
            )}
          </div>
        )}
      </section>

      {/* SCORE B: LIVE CONVERSATION MONITORING & AGENTIC INTERVENTION */}
      <section className="cyber-card-glow rounded-2xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <Volume2 className="w-6 h-6 text-cyan-300 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-lg font-bold text-white">Live Speakerphone Conversation Monitor</h2>
              <p className="text-xs text-slate-300">
                Android restricts apps from directly capturing cellular call audio. Put your call on <strong>speakerphone</strong> to monitor speech, or paste text / run the Demo Call.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 shrink-0">
            {monitoringSource !== 'mic' ? (
              <button
                type="button"
                onClick={startSpeakerphoneMonitoring}
                className="min-h-[48px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-teal-400 text-navy-950 font-bold text-sm inline-flex items-center gap-2"
              >
                <Mic className="w-4 h-4" />
                Start Speakerphone Monitor
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={togglePauseMonitoring}
                  className="min-h-[48px] px-4 py-2.5 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-200 font-bold text-sm inline-flex items-center gap-2"
                >
                  {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                  {isPaused ? 'Resume' : 'Pause'}
                </button>
                <button
                  type="button"
                  onClick={() => resetSession(true)}
                  className="min-h-[48px] px-4 py-2.5 rounded-xl bg-red-600 text-white font-bold text-sm inline-flex items-center gap-2"
                >
                  <Square className="w-4 h-4" />
                  Stop & Receipt
                </button>
              </>
            )}

            {monitoringSource !== 'demo' ? (
              <button
                type="button"
                onClick={startDemoCall}
                className="min-h-[48px] px-4 py-2.5 rounded-xl bg-navy-800 hover:bg-navy-700 border border-slate-700 text-white font-semibold text-sm inline-flex items-center gap-2"
              >
                <Play className="w-4 h-4 text-cyan-300" />
                Demo Call
              </button>
            ) : (
              <button
                type="button"
                onClick={() => resetSession(true)}
                className="min-h-[48px] px-4 py-2.5 rounded-xl bg-navy-800 border border-cyan-500/40 text-cyan-200 font-semibold text-sm inline-flex items-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                End Demo ({demoIndex}/{demoTotal})
              </button>
            )}
          </div>
        </div>

        {speechNotice && (
          <div className="rounded-xl bg-amber-500/10 border border-amber-500/35 px-4 py-2.5 text-xs text-amber-100">
            {speechNotice}
          </div>
        )}
      </section>

      {/* Agentic Safety Decision + Next Move + Pressure Ring */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 space-y-5">
          <PressureRing analysis={conversationAnalysis} isIdle={!isMonitoringActive} />

          {/* Agentic Safety Decision Card */}
          <div className={`rounded-2xl border p-5 space-y-3 ${agenticBannerStyle}`}>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider">
                Agentic Safety Decision
              </span>
              <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-black/30">
                {isMonitoringActive ? agenticDecision.level : 'STANDBY'}
              </span>
            </div>
            <h3 className="text-base font-bold text-white">
              {isMonitoringActive ? agenticDecision.headline : 'Monitoring Standby'}
            </h3>
            <p className="text-xs leading-relaxed">
              {isMonitoringActive
                ? agenticDecision.guidance
                : 'Combines Caller Reputation (Score A) + Conversation Risk (Score B) + Hard-stop rules to recommend safe actions.'}
            </p>
            {isMonitoringActive && (
              <ul className="space-y-1 text-xs pt-1 border-t border-white/10">
                {agenticDecision.recommendedActions.map((act, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5 text-cyan-300" />
                    <span>{act}</span>
                  </li>
                ))}
              </ul>
            )}
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={triggerManualTakeover}
                className="px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                Open HANG UP Screen
              </button>
              <button
                type="button"
                onClick={() => setActivePage(NAV_PAGES.ACTIVITY)}
                className="px-3.5 py-2 rounded-xl bg-navy-950/80 border border-slate-700 text-slate-200 text-xs font-semibold"
              >
                View Scam Receipt
              </button>
            </div>
          </div>
        </div>

        {/* Live Highlighted Transcript + Phrase Inspector + Next Move */}
        <div className="lg:col-span-7 space-y-5">
          {/* NEXT MOVE Prediction */}
          <div className="cyber-card-glow rounded-2xl p-5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-cyan-300">
                <BrainCircuit className="w-4 h-4" />
                NEXT MOVE Prediction
              </span>
              <span className="text-[11px] font-mono text-slate-400">
                {aiNextMove ? 'Gemini Context' : 'Pattern Possibility'}
              </span>
            </div>
            <p className="text-base md:text-lg font-bold text-white">
              {isMonitoringActive
                ? aiNextMove || conversationAnalysis.next_move?.possible_move
                : 'Possible next move: Start monitoring or run the Demo Call to anticipate what the caller may ask next.'}
            </p>
            <p className="text-[11px] text-slate-400">
              Labeled strictly as a possibility—not a guaranteed prediction.
            </p>
          </div>

          {/* Live Transcript with Tappable Highlighted Phrases */}
          <div className="cyber-card rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-white">
                Live Phrase Highlighting (Tap any highlighted phrase)
              </h3>
              <span className="text-xs font-mono text-slate-400">
                {conversationAnalysis.evidence.length} signals
              </span>
            </div>

            <div className="rounded-xl bg-navy-950/90 border border-slate-800 p-4 max-h-64 overflow-y-auto space-y-2.5">
              {segments.length === 0 && !interimTranscript ? (
                <p className="text-sm text-slate-400">
                  No active transcript yet. Tap “Start Speakerphone Monitor”, “Demo Call”, or paste call text below.
                </p>
              ) : (
                segments.map((seg, idx) => (
                  <div key={seg.id} className="text-sm text-slate-100 leading-relaxed border-b border-slate-800/80 pb-2 last:border-b-0">
                    <span className="text-[11px] font-mono text-slate-500 mr-2">#{idx + 1}</span>
                    {renderHighlightedSegment(seg.text, idx)}
                  </div>
                ))
              )}
              {interimTranscript && (
                <p className="text-sm text-cyan-300 italic">{interimTranscript}...</p>
              )}
            </div>

            {/* Inspected Phrase Detail Box */}
            {inspectedEvidence && (
              <div className="rounded-xl bg-navy-900 border border-cyan-500/50 p-4 space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-cyan-300 uppercase">
                    Tactic: {inspectedEvidence.tacticLabel} (+{inspectedEvidence.risk_contribution.toFixed(1)} risk)
                  </span>
                  <button
                    type="button"
                    onClick={() => setInspectedEvidence(null)}
                    aria-label="Close phrase explanation"
                    className="p-1 text-slate-400 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-white font-semibold">“{inspectedEvidence.matchedText}”</p>
                <p className="text-slate-300"><strong>Why suspicious:</strong> {inspectedEvidence.explanation}</p>
                <p className="text-slate-300"><strong>Caller goal:</strong> {inspectedEvidence.callerGoal}</p>
                <p className="text-teal-300"><strong>What to do next:</strong> {inspectedEvidence.recommendedAction}</p>
              </div>
            )}

            {/* Paste Fallback */}
            <form onSubmit={handlePasteAnalyze} className="flex flex-col sm:flex-row gap-2 pt-1">
              <textarea
                rows={2}
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                placeholder='Paste transcript (English, Hinglish, or Kannada), e.g. "Abhi OTP bataiye, aapka account block ho jayega"'
                className="flex-1 rounded-xl bg-navy-950 border border-slate-700 px-3 py-2 text-sm text-white placeholder:text-slate-500"
              />
              <button
                type="submit"
                className="min-h-[48px] px-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-navy-950 font-bold text-sm inline-flex items-center justify-center gap-1.5 shrink-0"
              >
                <Send className="w-4 h-4" />
                Analyse
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* 7 Signal Indicators + Playbook + Tactic Timeline */}
      <TacticDetectors detectedTactics={conversationAnalysis.detected_tactics} isIdle={!isMonitoringActive} />
      <PlaybookTracker analysis={conversationAnalysis} isIdle={!isMonitoringActive} />

      {isMonitoringActive && conversationAnalysis.evidence.length > 0 && (
        <section className="cyber-card rounded-2xl p-5 space-y-3">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Clock3 className="w-4 h-4 text-cyan-300" />
            Manipulation Timeline
          </h3>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {conversationAnalysis.evidence.map((ev) => (
              <button
                key={ev.id}
                type="button"
                onClick={() => setInspectedEvidence(ev)}
                className="w-full text-left rounded-xl bg-navy-950 border border-slate-800 hover:border-cyan-500/40 p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div>
                  <span className="font-mono text-cyan-300 mr-2">#{ev.sequence}</span>
                  <span className="font-bold text-amber-200 mr-2">{ev.tacticLabel}</span>
                  <span className="text-slate-200">“{ev.phrase}”</span>
                </div>
                <span className="font-mono text-slate-400">+{ev.risk_contribution.toFixed(1)}</span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
