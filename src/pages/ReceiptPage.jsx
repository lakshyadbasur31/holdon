import React, { useState } from 'react';
import { Check, Copy, Printer } from 'lucide-react';
import { TABS, useHoldOn } from '../context/HoldOnContext';

export default function ReceiptPage() {
  const { lastReceipt, callerNumber, setCallerNumber, startDemo, setActiveTab } = useHoldOn();
  const [copied, setCopied] = useState(false);

  if (!lastReceipt) {
    return (
      <div className="bg-[#FFFFFF] border-2 border-[#14161A] rounded-[6px] p-6 space-y-4">
        <h1 className="text-[28px] font-bold text-[#14161A]">Call Receipt</h1>
        <p className="text-[22px] text-[#14161A]">
          No call checked yet. Run the demo to see a receipt.
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={startDemo}
            className="min-h-[64px] px-5 bg-[#14161A] text-[#F6F3EC] border-2 border-[#14161A] rounded-[6px] font-bold text-[20px]"
          >
            Play demo call
          </button>
          <button
            type="button"
            onClick={() => setActiveTab(TABS.LISTEN)}
            className="min-h-[64px] px-5 bg-[#FFFFFF] text-[#14161A] border-2 border-[#14161A] rounded-[6px] font-bold text-[20px]"
          >
            Go to Listen
          </button>
        </div>
      </div>
    );
  }

  const formatPlainTextReceipt = () => {
    const lines = [
      'HOLDON LIVE — CALL CHECK RECEIPT',
      '----------------------------------------',
      `Date & time: ${lastReceipt.dateTime}`,
      `Duration: ${lastReceipt.durationSeconds}s`,
      `Source: ${lastReceipt.source}`,
      `Number that called: ${callerNumber.trim() || 'Not entered'}`,
      `Scam type: ${lastReceipt.scamType}`,
      `Highest playbook step: ${lastReceipt.highestStep}`,
      `Pressure peak: ${lastReceipt.pressurePeak}/10`,
      `Tactics detected: ${lastReceipt.tacticsDetected.length ? lastReceipt.tacticsDetected.join(', ') : 'None'}`,
      'Key phrases quoted:',
      ...(lastReceipt.keyPhrases.length
        ? lastReceipt.keyPhrases.map((p, i) => `  ${i + 1}. "${p}"`)
        : ['  None recorded']),
      '----------------------------------------',
      'Report financial cybercrime in India: Call 1930 or file at cybercrime.gov.in',
    ];
    return lines.join('\n');
  };

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(formatPlainTextReceipt());
    } catch {
      // Ignore clipboard restriction
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* One-page receipt card */}
      <article
        data-print-receipt="true"
        className="bg-[#FFFFFF] border-2 border-[#14161A] rounded-[6px] p-5 md:p-8 space-y-5"
      >
        <div className="border-b-2 border-[#14161A] pb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="text-[28px] font-bold text-[#14161A]">HOLDON LIVE RECEIPT</h1>
          <span className="font-mono text-[18px] font-bold text-[#4A4F58]">
            IN-MEMORY ONLY
          </span>
        </div>

        {/* Receipt rows with ruled lines */}
        <dl className="divide-y-2 divide-[#14161A] border-b-2 border-[#14161A]">
          <div className="py-3 flex flex-col sm:flex-row sm:justify-between gap-1">
            <dt className="font-bold text-[#4A4F58]">Date and time</dt>
            <dd className="font-mono font-bold text-[#14161A]">{lastReceipt.dateTime}</dd>
          </div>

          <div className="py-3 flex flex-col sm:flex-row sm:justify-between gap-1">
            <dt className="font-bold text-[#4A4F58]">Duration</dt>
            <dd className="font-mono font-bold text-[#14161A]">{lastReceipt.durationSeconds}s</dd>
          </div>

          <div className="py-3 flex flex-col sm:flex-row sm:justify-between gap-1">
            <dt className="font-bold text-[#4A4F58]">Number that called (optional)</dt>
            <dd className="font-mono font-bold text-[#14161A]">
              <span className="hidden print:inline">{callerNumber.trim() || 'Not entered'}</span>
              <input
                data-no-print="true"
                type="tel"
                value={callerNumber}
                onChange={(e) => setCallerNumber(e.target.value)}
                placeholder="Type number if known"
                aria-label="Number that called (optional)"
                className="font-mono bg-[#F6F3EC] text-[#14161A] border-2 border-[#14161A] rounded-[6px] px-3 py-1.5 text-[18px] w-full sm:w-64"
              />
            </dd>
          </div>

          <div className="py-3 flex flex-col sm:flex-row sm:justify-between gap-1">
            <dt className="font-bold text-[#4A4F58]">Scam type</dt>
            <dd className="font-bold text-[#14161A]">{lastReceipt.scamType}</dd>
          </div>

          <div className="py-3 flex flex-col sm:flex-row sm:justify-between gap-1">
            <dt className="font-bold text-[#4A4F58]">Highest playbook step</dt>
            <dd className="font-bold text-[#14161A]">{lastReceipt.highestStep}</dd>
          </div>

          <div className="py-3 flex flex-col sm:flex-row sm:justify-between gap-1">
            <dt className="font-bold text-[#4A4F58]">Pressure peak</dt>
            <dd className="font-mono font-bold text-[#14161A]">
              {Number.isInteger(lastReceipt.pressurePeak)
                ? lastReceipt.pressurePeak
                : lastReceipt.pressurePeak.toFixed(1)}
              /10
            </dd>
          </div>

          <div className="py-3 flex flex-col sm:flex-row sm:justify-between gap-1">
            <dt className="font-bold text-[#4A4F58]">Tactics detected</dt>
            <dd className="font-bold text-[#14161A]">
              {lastReceipt.tacticsDetected.length > 0
                ? lastReceipt.tacticsDetected.join(', ')
                : 'None detected'}
            </dd>
          </div>
        </dl>

        {/* Key phrases quoted */}
        <div className="space-y-2 border-b-2 border-[#14161A] pb-4">
          <h2 className="text-[20px] font-bold text-[#14161A]">Key phrases quoted</h2>
          {lastReceipt.keyPhrases.length === 0 ? (
            <p className="text-[20px] text-[#4A4F58]">No suspicious phrases detected.</p>
          ) : (
            <ul className="space-y-2 font-mono text-[18px] text-[#14161A]">
              {lastReceipt.keyPhrases.map((phrase, idx) => (
                <li key={idx} className="border-l-2 border-[#14161A] pl-3">
                  “{phrase}”
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Action buttons hidden on print */}
        <div data-no-print="true" className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleCopyText}
            className="min-h-[64px] px-5 bg-[#14161A] text-[#F6F3EC] border-2 border-[#14161A] rounded-[6px] font-bold text-[20px] inline-flex items-center gap-2"
          >
            {copied ? <Check className="w-5 h-5" strokeWidth={2} /> : <Copy className="w-5 h-5" strokeWidth={2} />}
            {copied ? 'Copied receipt' : 'Copy as text'}
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="min-h-[64px] px-5 bg-[#FFFFFF] text-[#14161A] border-2 border-[#14161A] rounded-[6px] font-bold text-[20px] inline-flex items-center gap-2"
          >
            <Printer className="w-5 h-5" strokeWidth={2} />
            Print
          </button>
        </div>

        {/* What to do with this */}
        <section className="space-y-2 pt-2">
          <h2 className="text-[22px] font-bold text-[#14161A]">What to do with this</h2>
          <ol className="list-decimal pl-6 space-y-2 text-[20px] text-[#14161A]">
            <li>
              If you lost money or shared banking details, call{' '}
              <a href="tel:1930" className="font-mono font-bold underline underline-offset-4">
                1930
              </a>{' '}
              immediately and share the caller number and time from this receipt.
            </li>
            <li>
              Submit a report on{' '}
              <a
                href="https://cybercrime.gov.in"
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold underline underline-offset-4"
              >
                cybercrime.gov.in
              </a>{' '}
              and attach the quoted phrases and screenshots.
            </li>
            <li>Note: this receipt stays only in memory and disappears when you close or reload this tab.</li>
          </ol>
        </section>
      </article>
    </div>
  );
}
