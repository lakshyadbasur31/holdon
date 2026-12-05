import React, { useState } from 'react';
import { Check, Copy, PhoneCall } from 'lucide-react';
import { useHoldOn } from '../context/HoldOnContext';

const CALLBACK_STEPS = [
  { id: 'cb-1', text: '1. Hang up.' },
  { id: 'cb-2', text: '2. Do NOT call back the number that called you.' },
  { id: 'cb-3', text: '3. Find the real number yourself (back of your card, official website).' },
  { id: 'cb-4', text: '4. Tell one person you trust.' },
];

const SAY_THIS_BANK = [
  'I never share OTPs, PINs, or passwords on any call. Goodbye.',
  'Police and courts do not arrest people over video calls. I am hanging up.',
  'I will visit the police station in person to check this. Goodbye.',
  'I will not install any app or share my screen with you.',
  'I will not transfer money to any verification or safe account.',
  'I do not make urgent financial decisions on the phone. I am ending this call.',
];

export default function ActPage() {
  const {
    familyCodeword,
    setFamilyCodeword,
    clearCodeword,
    calmSecondsLeft,
    calmRunning,
    setCalmRunning,
    resetCalmTimer,
    checkedCallbackSteps,
    toggleCallbackStep,
  } = useHoldOn();

  const [codewordInput, setCodewordInput] = useState(familyCodeword);
  const [showCodewordPrompt, setShowCodewordPrompt] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState(-1);
  const [paidUrgentOpen, setPaidUrgentOpen] = useState(false);

  const minutes = String(Math.floor(calmSecondsLeft / 60)).padStart(2, '0');
  const seconds = String(calmSecondsLeft % 60).padStart(2, '0');

  const handleSaveCodeword = (e) => {
    e.preventDefault();
    if (!codewordInput.trim()) return;
    setFamilyCodeword(codewordInput.trim());
  };

  const handleClearCodeword = () => {
    clearCodeword();
    setCodewordInput('');
    setShowCodewordPrompt(false);
  };

  const handleCopySentence = async (sentence, idx) => {
    try {
      await navigator.clipboard.writeText(sentence);
    } catch {
      // Ignore clipboard failure in non-HTTPS environments
    }
    setCopiedIndex(idx);
    setTimeout(() => setCopiedIndex(-1), 2000);
  };

  return (
    <div className="space-y-6">
      <h1 className="text-[28px] font-bold text-[#14161A]">
        Act safely
      </h1>

      {/* a) Callback Rule + 10-minute calm-down timer */}
      <section className="bg-[#FFFFFF] border-2 border-[#14161A] rounded-[6px] p-5 space-y-4">
        <h2 className="text-[24px] font-bold text-[#14161A]">Callback Rule</h2>

        <div className="space-y-2.5">
          {CALLBACK_STEPS.map((step) => {
            const checked = checkedCallbackSteps.includes(step.id);
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => toggleCallbackStep(step.id)}
                aria-pressed={checked}
                className={`min-h-[64px] w-full text-left px-4 py-3 rounded-[6px] border-2 flex items-center gap-3 font-bold text-[20px] ${
                  checked
                    ? 'bg-[#14161A] text-[#F6F3EC] border-[#14161A]'
                    : 'bg-[#F6F3EC] text-[#14161A] border-[#14161A]'
                }`}
              >
                <span className="w-7 h-7 rounded-[4px] border-2 border-current flex items-center justify-center shrink-0">
                  {checked && <Check className="w-5 h-5" strokeWidth={2.5} />}
                </span>
                <span>{step.text}</span>
              </button>
            );
          })}
        </div>

        {/* 10-minute calm-down timer */}
        <div className="border-t-2 border-[#14161A] pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-[18px] font-bold text-[#4A4F58]">
              10-minute calm-down timer
            </div>
            <div
              data-testid="calm-timer"
              className="font-mono text-[36px] font-bold text-[#14161A]"
            >
              {minutes}:{seconds}
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setCalmRunning(!calmRunning)}
              className="min-h-[64px] px-5 bg-[#14161A] text-[#F6F3EC] border-2 border-[#14161A] rounded-[6px] font-bold text-[20px]"
            >
              {calmRunning ? 'Pause timer' : 'Start timer'}
            </button>
            <button
              type="button"
              onClick={resetCalmTimer}
              className="min-h-[64px] px-5 bg-[#FFFFFF] text-[#14161A] border-2 border-[#14161A] rounded-[6px] font-bold text-[20px]"
            >
              Reset timer
            </button>
          </div>
        </div>
      </section>

      {/* b) Family Codeword */}
      <section className="bg-[#FFFFFF] border-2 border-[#14161A] rounded-[6px] p-5 space-y-4">
        <h2 className="text-[24px] font-bold text-[#14161A]">Family Codeword</h2>
        <p className="text-[20px] text-[#4A4F58]">
          Stored ONLY in localStorage on this device. Never uploaded anywhere.
        </p>

        {familyCodeword && (
          <div className="bg-[#F6F3EC] border-2 border-[#14161A] rounded-[6px] p-4">
            <div className="text-[18px] font-bold text-[#4A4F58]">Saved codeword on this device:</div>
            <div data-testid="saved-codeword" className="text-[24px] font-bold text-[#14161A]">
              {familyCodeword}
            </div>
          </div>
        )}

        <form onSubmit={handleSaveCodeword} className="flex flex-col sm:flex-row gap-3">
          <label htmlFor="family-codeword-input" className="sr-only">
            Family codeword
          </label>
          <input
            id="family-codeword-input"
            type="text"
            value={codewordInput}
            onChange={(e) => setCodewordInput(e.target.value)}
            placeholder="Enter a secret family word"
            className="flex-1 min-h-[64px] px-4 bg-[#F6F3EC] text-[#14161A] border-2 border-[#14161A] rounded-[6px] text-[20px]"
          />
          <button
            type="submit"
            className="min-h-[64px] px-5 bg-[#14161A] text-[#F6F3EC] border-2 border-[#14161A] rounded-[6px] font-bold text-[20px]"
          >
            Save codeword
          </button>
          <button
            type="button"
            onClick={handleClearCodeword}
            className="min-h-[64px] px-5 bg-[#FFFFFF] text-[#14161A] border-2 border-[#14161A] rounded-[6px] font-bold text-[20px]"
          >
            Clear
          </button>
        </form>

        <button
          type="button"
          onClick={() => setShowCodewordPrompt((v) => !v)}
          className="min-h-[64px] w-full sm:w-auto px-5 bg-[#FFFFFF] text-[#14161A] border-2 border-[#14161A] rounded-[6px] font-bold text-[20px]"
        >
          Ask the caller for the codeword
        </button>

        {showCodewordPrompt && (
          <div className="bg-[#F6F3EC] border-2 border-[#14161A] rounded-[6px] p-4 space-y-2">
            <p className="text-[20px] font-bold text-[#14161A]">
              Say: “Before I do anything, tell me our family codeword.”
            </p>
            <p className="text-[20px] text-[#14161A]">
              What “no” means: If the caller refuses, stalls, or tells you not to ask, hang up right away. A real relative in trouble will know your word.
            </p>
          </div>
        )}
      </section>

      {/* c) "Say this" bank */}
      <section className="bg-[#FFFFFF] border-2 border-[#14161A] rounded-[6px] p-5 space-y-4">
        <h2 className="text-[24px] font-bold text-[#14161A]">Say this</h2>

        <div className="space-y-3">
          {SAY_THIS_BANK.map((sentence, idx) => (
            <div
              key={idx}
              className="bg-[#F6F3EC] border-2 border-[#14161A] rounded-[6px] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <p className="text-[20px] font-bold text-[#14161A]">“{sentence}”</p>
              <button
                type="button"
                onClick={() => handleCopySentence(sentence, idx)}
                className="min-h-[64px] px-5 bg-[#14161A] text-[#F6F3EC] border-2 border-[#14161A] rounded-[6px] font-bold text-[18px] inline-flex items-center justify-center gap-2 shrink-0"
              >
                {copiedIndex === idx ? (
                  <>
                    <Check className="w-5 h-5" strokeWidth={2} />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-5 h-5" strokeWidth={2} />
                    Copy
                  </>
                )}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* d) Red button: "I already paid or shared something" */}
      <section className="space-y-4">
        <button
          type="button"
          onClick={() => setPaidUrgentOpen((v) => !v)}
          aria-expanded={paidUrgentOpen}
          className="min-h-[64px] w-full px-5 bg-[#C8201B] text-[#FFFFFF] border-2 border-[#C8201B] rounded-[6px] font-bold text-[22px]"
        >
          I already paid or shared something
        </button>

        {paidUrgentOpen && (
          <div className="bg-[#FFFFFF] border-2 border-[#C8201B] rounded-[6px] p-5 space-y-4">
            <h2 className="text-[24px] font-bold text-[#C8201B]">
              Do these steps in order right now
            </h2>
            <ol className="list-decimal pl-6 space-y-3 text-[20px] font-bold text-[#14161A]">
              <li>
                Call 1930 now:{' '}
                <a
                  href="tel:1930"
                  className="inline-flex items-center gap-1.5 underline underline-offset-4 min-h-[48px]"
                >
                  <PhoneCall className="w-5 h-5" strokeWidth={2} />
                  Dial 1930
                </a>
              </li>
              <li>Call your bank’s official number (printed on the back of your card).</li>
              <li>Keep screenshots and call details (transaction IDs, UTR numbers, caller phone numbers, and messages).</li>
              <li>
                File a complaint at{' '}
                <a
                  href="https://cybercrime.gov.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-4"
                >
                  cybercrime.gov.in
                </a>
                .
              </li>
              <li>Change your passwords and remove any screen-sharing apps from your phone.</li>
              <li>Do not pay anyone who offers to “recover” your money.</li>
            </ol>
          </div>
        )}
      </section>
    </div>
  );
}
