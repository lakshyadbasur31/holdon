import React from 'react';
import { CheckCircle2, Circle, FastForward } from 'lucide-react';

export default function PlaybookTracker({ analysis, isIdle }) {
  const stages = analysis?.playbook_stages || [];
  const detectedCount = isIdle ? 0 : stages.filter((s) => s.detected).length;
  const hasSkipped = !isIdle && stages.some((s) => s.status === 'skipped');

  return (
    <div className="cyber-card rounded-2xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Scam Sequence Tracker
          </p>
          <h3 className="text-lg font-bold text-white">
            Five-Stage Playbook{' '}
            {!isIdle && analysis?.current_playbook_stage !== 'NONE'
              ? `— ${analysis.current_playbook_stage}`
              : ''}
          </h3>
        </div>
        <span className="text-xs font-mono px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-500/25">
          {detectedCount} / 5 Stages
        </span>
      </div>

      {hasSkipped && (
        <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 px-3 py-2 text-xs text-amber-200 flex items-center gap-2">
          <FastForward className="w-4 h-4 text-amber-400 shrink-0" />
          Caller bypassed earlier stages directly into a higher-risk demand.
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-5 gap-2.5">
        {stages.map((stage) => {
          const isCurrent = !isIdle && stage.status === 'current';
          const isDetected = !isIdle && stage.status === 'detected';
          const isSkipped = !isIdle && stage.status === 'skipped';

          return (
            <div
              key={stage.id}
              className={`rounded-xl border p-3 transition ${
                isCurrent
                  ? 'border-cyan-400/70 bg-cyan-500/15'
                  : isDetected
                  ? 'border-teal-500/50 bg-teal-500/10'
                  : isSkipped
                  ? 'border-amber-500/35 border-dashed bg-amber-500/5'
                  : 'border-slate-800 bg-navy-950/60'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] font-mono mb-1">
                <span className="text-slate-400">0{stage.order}</span>
                {isCurrent ? (
                  <span className="text-cyan-300 font-bold">CURRENT</span>
                ) : isDetected ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-teal-400" />
                ) : isSkipped ? (
                  <span className="text-amber-300">BYPASSED</span>
                ) : (
                  <Circle className="w-3 h-3 text-slate-600" />
                )}
              </div>
              <div className="text-sm font-bold text-white">{stage.title}</div>
              <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-2">{stage.description}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
