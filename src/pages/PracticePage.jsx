import React, { useState } from 'react';
import { DRILL_SCENARIOS } from '../data/demoScenarios';
import { requestDrillTurn } from '../services/api';
import { useHoldOn } from '../context/HoldOnContext';

const TOTAL_TURNS = 6;

const SPOT_THE_SCAM_EXAMPLES = [
  {
    step: '1. Contact',
    example: '“I am calling from Mumbai Cyber Crime and CBI.”',
  },
  {
    step: '2. Accusation',
    example: '“Your Aadhaar was used in a money laundering parcel.”',
  },
  {
    step: '3. Isolation',
    example: '“Lock your door and do not tell your family.”',
  },
  {
    step: '4. Verification',
    example: '“Install AnyDesk and read out the 6-digit OTP.”',
  },
  {
    step: '5. Payment',
    example: '“Transfer your savings to the RBI safe account now.”',
  },
];

function evaluateCustomResponseLocally(text, turnData) {
  const lower = text.toLowerCase();
  const safeSignals =
    /\b(hang up|end this call|verify|independently|never share|won't share|not sharing|call 1930|call 112|visit.*branch|official|no otp|won't transfer|not transferring|family|lawyer|scam|fraud)\b/i.test(
      lower
    );
  const riskySignals =
    /\b(here is|my otp|my aadhaar|my pin|sending|transferring|installed anydesk|okay i will pay|code is)\b/i.test(
      lower
    );

  if (riskySignals) {
    return {
      score: 2,
      safe: false,
      note: 'Careful: never share IDs, OTPs, remote access, or money on a call.',
    };
  }
  if (safeSignals) {
    return {
      score: 16,
      safe: true,
      note: `Good step against ${turnData.tactics.join(' and ')}: you refused pressure.`,
    };
  }
  return {
    score: 9,
    safe: false,
    note: 'Staying polite keeps the caller talking. Refuse firmly and hang up.',
  };
}

export default function PracticePage() {
  const { backendStatus } = useHoldOn();
  const [scenarioId, setScenarioId] = useState(DRILL_SCENARIOS[0].id);
  const [drillState, setDrillState] = useState('setup');
  const [currentTurn, setCurrentTurn] = useState(1);
  const [history, setHistory] = useState([]);
  const [currentScammerLine, setCurrentScammerLine] = useState('');
  const [currentTactics, setCurrentTactics] = useState([]);
  const [customReply, setCustomReply] = useState('');
  const [loading, setLoading] = useState(false);
  const [finalReport, setFinalReport] = useState(null);

  const scenario = DRILL_SCENARIOS.find((s) => s.id === scenarioId) || DRILL_SCENARIOS[0];
  const scriptedTurnObj = scenario.turns[currentTurn - 1];

  const startDrill = () => {
    const first = scenario.turns[0];
    setHistory([]);
    setCurrentTurn(1);
    setCurrentScammerLine(first.scammer);
    setCurrentTactics(first.tactics);
    setCustomReply('');
    setFinalReport(null);
    setDrillState('active');
  };

  const buildDeterministicReport = (completedHistory) => {
    const rawScore = completedHistory.reduce((sum, item) => sum + (item.turnScore || 0), 0);
    const coolHeadScore = Math.min(100, Math.max(0, Math.round(rawScore)));
    const tacticsIdentified = [];
    const missedWarnings = [];
    const safeDecisions = [];

    completedHistory.forEach((item) => {
      if (item.safe) {
        safeDecisions.push(`Turn ${item.turn}: ${item.turnFeedback}`);
        (item.tactics || []).forEach((t) => {
          if (!tacticsIdentified.includes(t)) tacticsIdentified.push(t);
        });
      } else {
        missedWarnings.push(`Turn ${item.turn}: ${item.turnFeedback}`);
      }
    });

    return {
      coolHeadScore,
      tacticsIdentified: tacticsIdentified.length ? tacticsIdentified : ['Completed drill'],
      missedWarnings,
      safeDecisions: safeDecisions.length ? safeDecisions : ['Finished all 6 turns'],
      feedback:
        coolHeadScore >= 80
          ? 'Strong cool head. You refused pressure and chose to verify independently.'
          : 'When a caller rushes or isolates you, hang up and check using an official number.',
      nextTimeAdvice: 'Say: "I will verify this independently. I am ending this call."',
    };
  };

  const submitReply = async (replyText, optionMeta = null) => {
    if (!replyText.trim() || loading) return;
    setLoading(true);

    const localEval = optionMeta
      ? { score: optionMeta.score, safe: optionMeta.safe, note: optionMeta.note }
      : evaluateCustomResponseLocally(replyText, scriptedTurnObj);

    const turnEntry = {
      turn: currentTurn,
      scammerMessage: currentScammerLine,
      tactics: currentTactics,
      userReply: replyText.trim(),
      turnScore: localEval.score,
      safe: localEval.safe,
      turnFeedback: localEval.note,
    };

    const nextHistory = [...history, turnEntry];
    setHistory(nextHistory);
    setCustomReply('');

    if (currentTurn >= TOTAL_TURNS) {
      if (backendStatus.geminiConfigured) {
        const aiEval = await requestDrillTurn({
          mode: 'evaluate',
          scenarioTitle: scenario.title,
          turn: TOTAL_TURNS,
          history: nextHistory,
        });
        if (aiEval?.available && aiEval.evaluation) {
          setFinalReport(aiEval.evaluation);
          setDrillState('finished');
          setLoading(false);
          return;
        }
      }
      setFinalReport(buildDeterministicReport(nextHistory));
      setDrillState('finished');
      setLoading(false);
      return;
    }

    const nextTurnNumber = currentTurn + 1;
    const nextScripted = scenario.turns[nextTurnNumber - 1];

    if (backendStatus.geminiConfigured) {
      const aiRes = await requestDrillTurn({
        mode: 'next',
        scenarioTitle: scenario.title,
        turn: nextTurnNumber,
        history: nextHistory,
        userResponse: replyText.trim(),
      });
      if (aiRes?.available && aiRes.scammerMessage) {
        if (aiRes.turnFeedback) {
          const updated = [...nextHistory];
          updated[updated.length - 1] = {
            ...updated[updated.length - 1],
            turnFeedback: aiRes.turnFeedback,
            turnScore: Math.min(18, Math.max(0, Number(aiRes.turnScore) || localEval.score)),
          };
          setHistory(updated);
        }
        setCurrentScammerLine(aiRes.scammerMessage);
        setCurrentTactics(aiRes.tacticsUsed?.length ? aiRes.tacticsUsed : nextScripted.tactics);
        setCurrentTurn(nextTurnNumber);
        setLoading(false);
        return;
      }
    }

    setCurrentScammerLine(nextScripted.scammer);
    setCurrentTactics(nextScripted.tactics);
    setCurrentTurn(nextTurnNumber);
    setLoading(false);
  };

  return (
    <div className="space-y-6">
      {/* Required practice banner */}
      <div className="bg-[#FFFFFF] border-2 border-[#14161A] rounded-[6px] p-4 font-bold text-[20px] text-[#14161A]">
        This is practice. No real scammer is on the line.
      </div>

      {/* Spot the scam: 5 playbook steps with 1 example line each */}
      <section className="bg-[#FFFFFF] border-2 border-[#14161A] rounded-[6px] p-5 space-y-3">
        <h2 className="text-[24px] font-bold text-[#14161A]">Spot the scam</h2>
        <div className="divide-y-2 divide-[#14161A] border-t-2 border-b-2 border-[#14161A]">
          {SPOT_THE_SCAM_EXAMPLES.map((row) => (
            <div key={row.step} className="py-3 flex flex-col sm:flex-row sm:items-baseline gap-2">
              <span className="font-bold text-[#14161A] sm:w-48 shrink-0">{row.step}</span>
              <span className="text-[20px] text-[#4A4F58]">{row.example}</span>
            </div>
          ))}
        </div>
      </section>

      {/* 6-Turn Drill */}
      <section className="bg-[#FFFFFF] border-2 border-[#14161A] rounded-[6px] p-5 space-y-5">
        <h2 className="text-[24px] font-bold text-[#14161A]">Practice Drill (6 turns)</h2>

        {drillState === 'setup' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {DRILL_SCENARIOS.map((sc) => {
                const selected = sc.id === scenarioId;
                return (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => setScenarioId(sc.id)}
                    className={`min-h-[64px] p-4 rounded-[6px] border-2 text-left ${
                      selected
                        ? 'bg-[#14161A] text-[#F6F3EC] border-[#14161A]'
                        : 'bg-[#F6F3EC] text-[#14161A] border-[#14161A]'
                    }`}
                  >
                    <div className="font-bold text-[20px]">{sc.title}</div>
                    <div className={`text-[18px] mt-1 ${selected ? 'text-[#F6F3EC]' : 'text-[#4A4F58]'}`}>
                      {sc.description}
                    </div>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={startDrill}
              className="min-h-[64px] px-6 bg-[#14161A] text-[#F6F3EC] border-2 border-[#14161A] rounded-[6px] font-bold text-[20px]"
            >
              Start 6-turn drill
            </button>
          </div>
        )}

        {drillState === 'active' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#14161A] pb-3">
              <span className="font-mono font-bold text-[20px] text-[#14161A]">
                Turn {currentTurn} / {TOTAL_TURNS}
              </span>
              <button
                type="button"
                onClick={() => setDrillState('setup')}
                className="min-h-[48px] px-4 bg-[#FFFFFF] text-[#14161A] border-2 border-[#14161A] rounded-[6px] font-bold text-[18px]"
              >
                Change scenario
              </button>
            </div>

            <div className="bg-[#F6F3EC] border-2 border-[#14161A] rounded-[6px] p-4 space-y-2">
              <div className="text-[18px] font-bold text-[#4A4F58]">
                Caller says ({currentTactics.join(', ')}):
              </div>
              <p className="text-[22px] font-bold text-[#14161A]">“{currentScammerLine}”</p>
            </div>

            {scriptedTurnObj && (
              <div className="space-y-3">
                <div className="text-[18px] font-bold text-[#4A4F58]">Pick a reply:</div>
                {scriptedTurnObj.options.map((opt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    disabled={loading}
                    onClick={() => submitReply(opt.label, opt)}
                    className="min-h-[64px] w-full text-left p-4 bg-[#FFFFFF] hover:bg-[#F6F3EC] text-[#14161A] border-2 border-[#14161A] rounded-[6px] font-bold text-[20px]"
                  >
                    {opt.label}
                  </button>
                ))}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    submitReply(customReply);
                  }}
                  className="flex flex-col sm:flex-row gap-3 pt-2"
                >
                  <label htmlFor="drill-custom-reply" className="sr-only">
                    Write your own reply
                  </label>
                  <input
                    id="drill-custom-reply"
                    type="text"
                    value={customReply}
                    onChange={(e) => setCustomReply(e.target.value)}
                    placeholder="Or write your own reply (no real personal info)"
                    className="flex-1 min-h-[64px] px-4 bg-[#F6F3EC] text-[#14161A] border-2 border-[#14161A] rounded-[6px] text-[20px]"
                  />
                  <button
                    type="submit"
                    disabled={loading || !customReply.trim()}
                    className="min-h-[64px] px-6 bg-[#14161A] text-[#F6F3EC] border-2 border-[#14161A] rounded-[6px] font-bold text-[20px] disabled:opacity-50"
                  >
                    {loading ? 'Checking...' : 'Send'}
                  </button>
                </form>
              </div>
            )}
          </div>
        )}

        {drillState === 'finished' && finalReport && (
          <div className="space-y-4">
            <div className="bg-[#F6F3EC] border-2 border-[#14161A] rounded-[6px] p-5 space-y-2">
              <div className="text-[18px] font-bold text-[#4A4F58]">COOL HEAD SCORE</div>
              <div className="font-mono text-[40px] font-bold text-[#14161A]">
                {finalReport.coolHeadScore} / 100
              </div>
              <p className="text-[20px] text-[#14161A]">{finalReport.feedback}</p>
            </div>

            <div className="space-y-2 text-[20px]">
              <p>
                <strong>Tactics handled:</strong> {(finalReport.tacticsIdentified || []).join(', ')}
              </p>
              <p>
                <strong>Next time:</strong> {finalReport.nextTimeAdvice}
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={startDrill}
                className="min-h-[64px] px-5 bg-[#14161A] text-[#F6F3EC] border-2 border-[#14161A] rounded-[6px] font-bold text-[20px]"
              >
                Try again
              </button>
              <button
                type="button"
                onClick={() => setDrillState('setup')}
                className="min-h-[64px] px-5 bg-[#FFFFFF] text-[#14161A] border-2 border-[#14161A] rounded-[6px] font-bold text-[20px]"
              >
                Pick another scenario
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
