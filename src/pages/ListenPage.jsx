import React, { useState } from 'react';
import { Mic, Play, Square } from 'lucide-react';
import PressureRing from '../components/PressureRing';
import PlaybookTracker from '../components/PlaybookTracker';
import TacticDetectors from '../components/TacticDetectors';
import { useHoldOn } from '../context/HoldOnContext';

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function renderUnderlinedText(text, matchedTerms) {
  if (!matchedTerms || matchedTerms.length === 0) return text;
  const unique = [...new Set(matchedTerms.filter(Boolean))];
  if (unique.length === 0) return text;

  const regex = new RegExp(`(${unique.map(escapeRegExp).join('|')})`, 'gi');
  const parts = text.split(regex);

  return parts.map((part, idx) => {
    const isMatch = unique.some((term) => term.toLowerCase() === part.toLowerCase());
    if (isMatch) {
      return (
        <u key={idx} className="font-bold underline decoration-2 underline-offset-4">
          {part}
        </u>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export default function ListenPage() {
  const {
    sessionMode,
    isIdle,
    segments,
    interimTranscript,
    analysis,
    aiNextMove,
    micUnavailableNote,
    demoIndex,
    demoTotal,
    startListening,
    stopAndResetToIdle,
    checkPastedText,
    startDemo,
  } = useHoldOn();

  const [pasteText, setPasteText] = useState('');

  const handlePasteSubmit = (e) => {
    e.preventDefault();
    if (!pasteText.trim()) return;
    checkPastedText(pasteText);
    setPasteText('');
  };

  const nextMoveText = isIdle
    ? 'Start listening or play the demo call to see what a caller may try next.'
    : aiNextMove || analysis.next_move?.possible_move;

  return (
    <div className="space-y-5">
      {/* Top Action Row: Two large buttons >= 64px tall */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {sessionMode === 'listening' ? (
          <button
            type="button"
            onClick={stopAndResetToIdle}
            className="min-h-[64px] px-5 bg-[#FFFFFF] text-[#14161A] border-2 border-[#14161A] rounded-[6px] font-bold text-[20px] inline-flex items-center justify-center gap-2.5 hover:bg-[#F6F3EC]"
          >
            <Square className="w-5 h-5" strokeWidth={2} />
            Stop listening
          </button>
        ) : (
          <button
            type="button"
            onClick={startListening}
            className="min-h-[64px] px-5 bg-[#14161A] text-[#F6F3EC] border-2 border-[#14161A] rounded-[6px] font-bold text-[20px] inline-flex items-center justify-center gap-2.5 hover:bg-[#2A2E36]"
          >
            <Mic className="w-5 h-5" strokeWidth={2} />
            Start listening
          </button>
        )}

        {sessionMode === 'demo' ? (
          <button
            type="button"
            onClick={stopAndResetToIdle}
            className="min-h-[64px] px-5 bg-[#FFFFFF] text-[#14161A] border-2 border-[#14161A] rounded-[6px] font-bold text-[20px] inline-flex items-center justify-center gap-2.5 hover:bg-[#F6F3EC]"
          >
            <Square className="w-5 h-5" strokeWidth={2} />
            Stop demo ({demoIndex}/{demoTotal})
          </button>
        ) : (
          <button
            type="button"
            onClick={startDemo}
            className="min-h-[64px] px-5 bg-[#14161A] text-[#F6F3EC] border-2 border-[#14161A] rounded-[6px] font-bold text-[20px] inline-flex items-center justify-center gap-2.5 hover:bg-[#2A2E36]"
          >
            <Play className="w-5 h-5" strokeWidth={2} />
            Play demo call
          </button>
        )}
      </div>

      {/* Center Pressure Ring */}
      <PressureRing analysis={analysis} isIdle={isIdle} />

      {/* Prominent Card: "They will probably say next:" */}
      <section
        aria-label="Predicted next move"
        className="bg-[#FFFFFF] border-2 border-[#14161A] rounded-[6px] p-5"
      >
        <h2 className="text-[20px] font-bold text-[#4A4F58] mb-1">
          They will probably say next:
        </h2>
        <p className="text-[24px] font-bold leading-snug text-[#14161A]">
          {nextMoveText}
        </p>
      </section>

      {/* Playbook Tracker: 5 labeled steps in a row */}
      <PlaybookTracker analysis={analysis} isIdle={isIdle} />

      {/* 5 Tactic Chips */}
      <TacticDetectors detectedTactics={analysis.detected_tactics} isIdle={isIdle} />

      {/* Caption Strip with detected phrases underlined (not colored backgrounds) */}
      <section
        aria-label="Call captions"
        className="bg-[#FFFFFF] border-2 border-[#14161A] rounded-[6px] p-4 md:p-5 space-y-3"
      >
        <h2 className="text-[20px] font-bold text-[#14161A]">What is being said</h2>

        {segments.length === 0 && !interimTranscript ? (
          <p className="text-[20px] text-[#4A4F58]">
            Put the call on speaker and tap Start listening, or play the demo call.
          </p>
        ) : (
          <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
            {segments.map((seg, idx) => {
              const matchedTerms = analysis.evidence
                .filter((ev) => ev.segmentIndex === idx + 1)
                .map((ev) => ev.matchedText);

              return (
                <p
                  key={seg.id}
                  className="text-[20px] text-[#14161A] border-b border-[#DDD8CD] pb-2 last:border-b-0"
                >
                  {renderUnderlinedText(seg.text, matchedTerms)}
                </p>
              );
            })}
            {interimTranscript && (
              <p className="text-[20px] text-[#4A4F58] italic">{interimTranscript}...</p>
            )}
          </div>
        )}
      </section>

      {/* Paste Box Fallback (always available, calm note when mic is unavailable/denied) */}
      <section
        aria-label="Paste text fallback"
        className="bg-[#FFFFFF] border-2 border-[#14161A] rounded-[6px] p-4 md:p-5 space-y-3"
      >
        <h2 className="text-[20px] font-bold text-[#14161A]">
          {micUnavailableNote
            ? 'Microphone unavailable — paste what the caller said'
            : 'Or paste what the caller said'}
        </h2>
        <form onSubmit={handlePasteSubmit} className="space-y-3">
          <label htmlFor="paste-call-text" className="sr-only">
            Paste suspicious call text
          </label>
          <textarea
            id="paste-call-text"
            rows={2}
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            placeholder='Example: "I am calling from CBI. Do not tell your family. Share your OTP now."'
            className="w-full bg-[#F6F3EC] text-[#14161A] border-2 border-[#14161A] rounded-[6px] p-3 text-[20px] placeholder:text-[#4A4F58]"
          />
          <button
            type="submit"
            className="min-h-[64px] px-6 bg-[#14161A] text-[#F6F3EC] border-2 border-[#14161A] rounded-[6px] font-bold text-[20px] hover:bg-[#2A2E36]"
          >
            Check pasted text
          </button>
        </form>
      </section>
    </div>
  );
}
