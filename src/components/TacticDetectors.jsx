import React from 'react';

const TACTIC_ORDER = [
  { id: 'authority', label: 'Authority' },
  { id: 'urgency', label: 'Urgency' },
  { id: 'secrecy', label: 'Secrecy' },
  { id: 'money_data', label: 'Money or data' },
  { id: 'isolation', label: 'Isolation' },
];

export default function TacticDetectors({ detectedTactics, isIdle }) {
  return (
    <section
      aria-label="Pressure tactics detected"
      className="bg-[#FFFFFF] border-2 border-[#14161A] rounded-[6px] p-4 md:p-5"
    >
      <h2 className="text-[20px] font-bold text-[#14161A] mb-3">
        Tactics used
      </h2>

      <div className="flex flex-wrap gap-2.5">
        {TACTIC_ORDER.map((item) => {
          const detected = !isIdle && Boolean(detectedTactics?.[item.id]?.detected);
          return (
            <div
              key={item.id}
              data-tactic-active={detected ? 'true' : 'false'}
              className={`min-h-[48px] px-4 py-2 rounded-[6px] border-2 inline-flex items-center font-bold text-[18px] ${
                detected
                  ? 'bg-[#C8201B] text-[#FFFFFF] border-[#C8201B]'
                  : 'bg-[#FFFFFF] text-[#14161A] border-[#14161A]'
              }`}
            >
              {item.label}
            </div>
          );
        })}
      </div>
    </section>
  );
}
