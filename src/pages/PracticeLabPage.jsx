import React, { useState } from 'react';
import { Award, BookOpen, CheckCircle2, Send, ShieldAlert } from 'lucide-react';
import { DRILL_SCENARIOS } from '../data/demoScenarios';
import { PRACTICE_QUIZZES, REGIONAL_SAMPLE_PHRASES } from '../data/localization';
import { requestDrillTurn } from '../services/api';
import { useHoldOn } from '../context/HoldOnContext';

const TOTAL_TURNS = 6;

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

  if (riskySignals) return { score: 2, safe: false, note: 'Careful: never share IDs, OTPs, remote apps, or payments.' };
  if (safeSignals) return { score: 16, safe: true, note: `Strong response against ${turnData.tactics.join(' & ')}.` };
  return { score: 9, safe: false, note: 'Refuse firmly and end the call instead of negotiating.' };
}

export default function PracticeLabPage() {
  const { backendStatus, recordStatEvent, startDemoCall } = useHoldOn();

  // Quiz state
  const [quizAnswers, setQuizAnswers] = useState({});

  // 6-turn drill state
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

  const quizCorrectCount = PRACTICE_QUIZZES.filter((q) => quizAnswers[q.id] === q.correctIndex).length;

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

  const finishDrill = (completedHistory, report) => {
    setFinalReport(report);
    setDrillState('finished');
    setLoading(false);
    recordStatEvent(
      (prev) => ({
        ...prev,
        bestPracticeScore: Math.max(prev.bestPracticeScore ?? 0, report.coolHeadScore),
      }),
      { type: 'practice_drill', label: `Completed 6-turn drill (Cool Head Score: ${report.coolHeadScore}/100)` }
    );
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
          finishDrill(nextHistory, aiEval.evaluation);
          return;
        }
      }
      const rawScore = nextHistory.reduce((sum, item) => sum + (item.turnScore || 0), 0);
      const coolHeadScore = Math.min(100, Math.max(0, Math.round(rawScore)));
      finishDrill(nextHistory, {
        coolHeadScore,
        tacticsIdentified: [...new Set(nextHistory.filter((h) => h.safe).flatMap((h) => h.tactics))],
        feedback:
          coolHeadScore >= 80
            ? 'Strong composure! You resisted urgency and verified independently.'
            : 'Practice ending calls immediately when secrecy, threats, or OTPs appear.',
        nextTimeAdvice: 'Say: "I will verify this independently. I am ending this call."',
      });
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
      <div className="cyber-card-glow rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-bold text-cyan-200">
          <BookOpen className="w-5 h-5 text-cyan-300" />
          This is practice. Fictional training scenarios only—no real scammer is on the line.
        </div>
        <button
          type="button"
          onClick={startDemoCall}
          className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-navy-950 font-bold text-xs"
        >
          Launch Fake Call Simulation
        </button>
      </div>

      {/* Regional Hinglish & Kannada Examples */}
      <section className="cyber-card rounded-2xl p-5 space-y-3">
        <h2 className="text-lg font-bold text-white">Regional Scam Phrases (Hinglish & Kannada)</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {REGIONAL_SAMPLE_PHRASES.map((item) => (
            <div key={item.phrase} className="rounded-xl bg-navy-950 border border-slate-800 p-3 text-xs">
              <span className="text-cyan-300 font-bold uppercase">{item.lang}: </span>
              <span className="text-slate-100">“{item.phrase}”</span>
            </div>
          ))}
        </div>
      </section>

      {/* Spot the Scam Quiz */}
      <section className="cyber-card rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white">Spot the Scam Challenges</h2>
          <span className="font-mono text-xs text-cyan-300">
            Score: {quizCorrectCount} / {PRACTICE_QUIZZES.length}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {PRACTICE_QUIZZES.map((q) => {
            const chosen = quizAnswers[q.id];
            const answered = chosen !== undefined;
            const isCorrect = chosen === q.correctIndex;
            return (
              <div key={q.id} className="rounded-xl bg-navy-950/80 border border-slate-800 p-4 space-y-3">
                <span className="text-[11px] font-bold uppercase text-cyan-300">{q.type}</span>
                <p className="text-sm font-semibold text-white">{q.prompt}</p>
                <div className="space-y-2">
                  {q.options.map((opt, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setQuizAnswers((prev) => ({ ...prev, [q.id]: idx }))}
                      className={`w-full text-left p-2.5 rounded-xl border text-xs transition ${
                        chosen === idx
                          ? idx === q.correctIndex
                            ? 'bg-teal-500/20 border-teal-400 text-teal-100'
                            : 'bg-red-500/20 border-red-400 text-red-100'
                          : 'bg-navy-900 border-slate-700 text-slate-200 hover:border-slate-500'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
                {answered && (
                  <p className={`text-xs ${isCorrect ? 'text-teal-300' : 'text-amber-200'}`}>
                    {isCorrect ? 'Correct: ' : 'Note: '}
                    {q.explanation}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 6-Turn Simulated Scammer Drill */}
      <section className="cyber-card rounded-2xl p-5 space-y-4">
        <h2 className="text-lg font-bold text-white">6-Turn Simulated Scammer Drill</h2>

        {drillState === 'setup' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {DRILL_SCENARIOS.map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => setScenarioId(sc.id)}
                  className={`p-4 rounded-xl border text-left ${
                    sc.id === scenarioId ? 'border-cyan-400 bg-cyan-500/10' : 'border-slate-800 bg-navy-950'
                  }`}
                >
                  <div className="font-bold text-white text-sm">{sc.title}</div>
                  <p className="text-xs text-slate-400 mt-1">{sc.description}</p>
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={startDrill}
              className="min-h-[48px] px-6 py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-teal-400 text-navy-950 font-bold text-sm"
            >
              Start 6-Turn Drill
            </button>
          </div>
        )}

        {drillState === 'active' && scriptedTurnObj && (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs font-mono text-cyan-300">
              <span>Turn {currentTurn} / {TOTAL_TURNS}</span>
              <span>Tactics: {currentTactics.join(', ')}</span>
            </div>
            <div className="rounded-xl bg-amber-500/10 border border-amber-500/40 p-4 text-base font-semibold text-white">
              “{currentScammerLine}”
            </div>
            <div className="space-y-2">
              {scriptedTurnObj.options.map((opt, i) => (
                <button
                  key={i}
                  type="button"
                  disabled={loading}
                  onClick={() => submitReply(opt.label, opt)}
                  className="w-full text-left p-3 rounded-xl bg-navy-950 hover:bg-navy-800 border border-slate-700 text-sm text-slate-100"
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitReply(customReply);
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={customReply}
                onChange={(e) => setCustomReply(e.target.value)}
                placeholder="Or type your own fictional reply..."
                className="flex-1 rounded-xl bg-navy-950 border border-slate-700 px-3 py-2 text-sm text-white"
              />
              <button
                type="submit"
                disabled={loading || !customReply.trim()}
                className="px-4 py-2 rounded-xl bg-cyan-500 text-navy-950 font-bold text-sm inline-flex items-center gap-1.5"
              >
                <Send className="w-4 h-4" />
                Reply
              </button>
            </form>
          </div>
        )}

        {drillState === 'finished' && finalReport && (
          <div className="rounded-2xl bg-navy-950 border border-cyan-500/40 p-5 space-y-3">
            <div className="flex items-center gap-2 text-cyan-300 text-xs font-bold uppercase">
              <Award className="w-4 h-4" />
              Cool Head Score
            </div>
            <div className="font-mono text-3xl font-extrabold text-white">
              {finalReport.coolHeadScore} / 100
            </div>
            <p className="text-sm text-slate-200">{finalReport.feedback}</p>
            <p className="text-xs text-teal-300">
              <CheckCircle2 className="w-3.5 h-3.5 inline mr-1" />
              Next time: {finalReport.nextTimeAdvice}
            </p>
            <button
              type="button"
              onClick={startDrill}
              className="px-5 py-2.5 rounded-xl bg-cyan-500 text-navy-950 font-bold text-sm"
            >
              Try Again
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
