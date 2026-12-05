import React from 'react';
import {
  AlertTriangle,
  BadgeAlert,
  Clock,
  EyeOff,
  FileKey2,
  Lock,
  Wallet,
} from 'lucide-react';

const ICONS = {
  authority: BadgeAlert,
  urgency: Clock,
  threats: AlertTriangle,
  secrecy: EyeOff,
  isolation: Lock,
  personal_data: FileKey2,
  money: Wallet,
};

export default function TacticDetectors({ detectedTactics, isIdle }) {
  const items = Object.values(detectedTactics || {});

  return (
    <div className="cyber-card rounded-2xl p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Seven Signal Indicators
          </p>
          <h3 className="text-lg font-bold text-white">Manipulation Tactics Detected</h3>
        </div>
        <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-500/25">
          {isIdle ? 0 : items.filter((t) => t.detected).length} / {items.length} Active
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-2.5">
        {items.map((tactic) => {
          const Icon = ICONS[tactic.id] || AlertTriangle;
          const active = !isIdle && tactic.detected;
          const isCritical = active && (tactic.id === 'money' || tactic.id === 'personal_data' || tactic.id === 'threats');

          return (
            <div
              key={tactic.id}
              className={`rounded-xl border p-3 transition ${!active
                ? 'bg-navy-950/60 border-slate-800 text-slate-400'
                : isCritical
                  ? 'bg-red-500/15 border-red-500/50 text-red-100'
                  : 'bg-amber-500/15 border-amber-500/45 text-amber-100'
                }`}
            >
              <div className="flex items-center justify-between gap-1.5 mb-1.5">
                <Icon
                  className={`w-4 h-4 shrink-0 ${!active ? 'text-slate-500' : isCritical ? 'text-red-400' : 'text-amber-400'
                    }`}
                />
                <span
                  className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded-full ${!active
                    ? 'bg-slate-800 text-slate-400'
                    : isCritical
                      ? 'bg-red-500/25 text-red-200'
                      : 'bg-amber-500/25 text-amber-200'
                    }`}
                >
                  {active ? 'Detected' : 'Off'}
                </span>
              </div>
              <div className="text-xs font-bold text-white">{tactic.label}</div>
              <p className="text-[11px] text-slate-300 mt-1 line-clamp-2">
                {active ? tactic.explanation : tactic.description}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
