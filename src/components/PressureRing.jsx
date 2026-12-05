import React from 'react';
import { AlertOctagon, AlertTriangle, CheckCircle2, Gauge } from 'lucide-react';

export default function PressureRing({ analysis, isIdle }) {
  const score = isIdle ? null : analysis?.risk_score ?? 0;
  const level = isIdle ? 'IDLE' : analysis?.risk_level ?? 'LOW';
  const pressureScore = isIdle ? 0 : analysis?.pressure?.pressureScore ?? 0;

  let stroke = '#334155';
  let badgeClass = 'bg-slate-800 text-slate-300 border-slate-700';
  let StatusIcon = CheckCircle2;

  if (!isIdle) {
    if (level === 'CRITICAL') {
      stroke = '#EF4444';
      badgeClass = 'bg-red-500/20 text-red-200 border-red-500/50';
      StatusIcon = AlertOctagon;
    } else if (level === 'HIGH' || level === 'CAUTION') {
      stroke = '#F59E0B';
      badgeClass = 'bg-amber-500/15 text-amber-200 border-amber-500/40';
      StatusIcon = AlertTriangle;
    } else {
      stroke = '#22D3EE';
      badgeClass = 'bg-cyan-500/15 text-cyan-200 border-cyan-500/35';
    }
  }

  const radius = 72;
  const strokeWidth = 11;
  const size = (radius + strokeWidth) * 2;
  const circumference = 2 * Math.PI * radius;
  const progress = isIdle || score === null ? 0 : Math.max(0, Math.min(1, score / 10));
  const dashOffset = circumference * (1 - progress);

  return (
    <div className="cyber-card rounded-2xl p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Score B · Conversation Risk
          </p>
          <h3 className="text-lg font-bold text-white">Manipulation & Pressure</h3>
        </div>
        <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${badgeClass}`}>
          <StatusIcon className="w-3.5 h-3.5" />
          {isIdle ? 'STANDBY' : level}
        </span>
      </div>

      <div className="flex flex-col items-center">
        <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
          <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="transparent"
              stroke="rgba(148,163,184,0.16)"
              strokeWidth={strokeWidth}
            />
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="transparent"
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className="transition-all duration-700 ease-out"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="font-mono text-3xl font-bold text-white">
              {isIdle || score === null ? '--' : score.toFixed(1)}
            </span>
            <span className="text-xs text-slate-400">{isIdle ? 'Idle' : 'out of 10'}</span>
          </div>
        </div>

        {!isIdle && (
          <div className="mt-2 flex items-center gap-4 text-xs font-mono text-slate-300">
            <span>Previous: {(analysis?.previous_score ?? 0).toFixed(1)}</span>
            <span>Delta: {(analysis?.score_delta ?? 0) >= 0 ? `+${(analysis?.score_delta ?? 0).toFixed(1)}` : analysis?.score_delta?.toFixed(1)}</span>
          </div>
        )}
      </div>

      {/* Psychological Pressure Detector Bar (0-10) */}
      <div className="rounded-xl bg-navy-950/80 border border-slate-800 p-3.5 space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-200">
            <Gauge className="w-4 h-4 text-cyan-300" />
            Pressure Detector
          </span>
          <span className="font-mono font-bold text-cyan-300">
            {isIdle ? '--' : `${pressureScore.toFixed(1)} / 10`}
          </span>
        </div>
        <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
          <div
            className={`h-full transition-all duration-500 ${
              pressureScore >= 7 ? 'bg-red-500' : pressureScore >= 4 ? 'bg-amber-400' : 'bg-cyan-400'
            }`}
            style={{ width: `${(pressureScore / 10) * 100}%` }}
          />
        </div>
        <p className="text-xs text-slate-400">
          {isIdle
            ? 'Start speakerphone monitoring or the demo call to track pressure patterns.'
            : analysis?.pressure?.pressureExplanation}
        </p>
      </div>

      <p className="text-xs text-slate-300 leading-relaxed">
        {isIdle ? 'Waiting for active call monitoring.' : analysis?.explanation}
      </p>
      <p className="text-[11px] text-slate-500">
        {analysis?.disclaimer} Does not infer emotion directly from voice tone.
      </p>
    </div>
  );
}
