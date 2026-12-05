import React from 'react';

export default function PressureRing({ analysis, isIdle }) {
  const score = isIdle ? null : analysis?.risk_score ?? 0;

  let strokeColor = '#4A4F58';
  let statusText = 'Standby';

  if (!isIdle && score !== null) {
    if (score >= 7) {
      strokeColor = '#C8201B';
      statusText = score >= 9 ? 'High danger' : 'Stop and check';
    } else if (score >= 4) {
      strokeColor = '#B26A00';
      statusText = 'Be careful';
    } else {
      strokeColor = '#17693F';
      statusText = 'Low pressure';
    }
  }

  const radius = 92;
  const strokeWidth = 14;
  const size = (radius + strokeWidth) * 2;
  const circumference = 2 * Math.PI * radius;
  const progress = isIdle || score === null ? 0 : Math.max(0, Math.min(1, score / 10));
  const dashOffset = circumference * (1 - progress);

  const formattedScore =
    score === null ? '--' : Number.isInteger(score) ? `${score}/10` : `${score.toFixed(1)}/10`;

  return (
    <div className="bg-[#FFFFFF] border-2 border-[#14161A] rounded-[6px] p-5 flex flex-col items-center text-center">
      <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke="#DDD8CD"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinecap="butt"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className="ring-transition transition-all duration-700 ease-in-out"
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center px-3">
          <span className="text-[18px] font-bold text-[#14161A]">Pressure</span>
          <span
            data-testid="pressure-value"
            className="font-mono text-[32px] font-bold leading-tight text-[#14161A]"
          >
            {formattedScore}
          </span>
        </div>
      </div>

      <p className="mt-2 text-[20px] font-bold text-[#14161A]">
        {isIdle ? 'Ready when you start' : statusText}
      </p>
    </div>
  );
}
