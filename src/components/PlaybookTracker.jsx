import React from 'react';
import { Check } from 'lucide-react';

export default function PlaybookTracker({ analysis, isIdle }) {
  const stages = analysis?.playbook_stages || [
    { id: 'CONTACT', title: 'Contact', status: 'upcoming' },
    { id: 'ACCUSATION', title: 'Accusation', status: 'upcoming' },
    { id: 'ISOLATION', title: 'Isolation', status: 'upcoming' },
    { id: 'VERIFICATION', title: 'Verification', status: 'upcoming' },
    { id: 'PAYMENT', title: 'Payment', status: 'upcoming' },
  ];

  return (
    <section
      aria-label="Playbook steps"
      className="bg-[#FFFFFF] border-2 border-[#14161A] rounded-[6px] p-4 md:p-5"
    >
      <h2 className="text-[20px] font-bold text-[#14161A] mb-3">
        Scam playbook steps
      </h2>

      <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
        {stages.map((stage, idx) => {
          const isCurrent = !isIdle && stage.status === 'current';
          const isPassed = !isIdle && stage.status === 'detected';

          const styleClass = isCurrent
            ? 'bg-[#14161A] text-[#F6F3EC] border-[#14161A]'
            : isPassed
              ? 'bg-[#FFFFFF] text-[#14161A] border-[#14161A]'
              : 'bg-[#F6F3EC] text-[#4A4F58] border-[#C5BFB2]';

          return (
            <div
              key={stage.id}
              data-stage-status={isIdle ? 'idle' : stage.status}
              className={`min-h-[56px] px-3 py-2.5 rounded-[6px] border-2 flex items-center justify-between gap-2 font-bold text-[18px] ${styleClass}`}
            >
              <span>
                <span className="font-mono mr-1.5">{idx + 1}.</span>
                {stage.title}
              </span>
              {isPassed && <Check className="w-5 h-5 shrink-0" strokeWidth={2.5} aria-label="Passed" />}
            </div>
          );
        })}
      </div>
    </section>
  );
}
