import React from 'react';
import { TABS, useHoldOn } from '../context/HoldOnContext';

export default function AboutPrivacyPage() {
  const { setActiveTab, speechLang, setSpeechLang, backendStatus } = useHoldOn();

  return (
    <div className="space-y-6">
      <h1 className="text-[28px] font-bold text-[#14161A]">About and privacy</h1>

      <section className="bg-[#FFFFFF] border-2 border-[#14161A] rounded-[6px] p-5 space-y-4">
        <h2 className="text-[24px] font-bold text-[#14161A]">How HoldOn Live protects your privacy</h2>
        <ul className="list-disc pl-6 space-y-2 text-[20px] text-[#14161A]">
          <li>Call audio is never recorded or saved.</li>
          <li>Call captions and the Call Receipt stay in memory only and clear when you close or reload the page.</li>
          <li>Your Family Codeword is saved only in localStorage on this device and can be cleared anytime on the Act tab.</li>
          <li>Web browsers cannot intercept cellular phone calls or hang up the phone for you. Put calls on speaker and hang up yourself.</li>
          <li>The pressure score (0–10) is a guide based on caller phrases, not legal proof of fraud.</li>
        </ul>
      </section>

      <section className="bg-[#FFFFFF] border-2 border-[#14161A] rounded-[6px] p-5 space-y-4">
        <h2 className="text-[24px] font-bold text-[#14161A]">Voice language & engine status</h2>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <label htmlFor="about-lang" className="font-bold text-[20px] text-[#14161A]">
            Speech recognition accent
          </label>
          <select
            id="about-lang"
            value={speechLang}
            onChange={(e) => setSpeechLang(e.target.value)}
            className="min-h-[56px] px-4 bg-[#F6F3EC] text-[#14161A] border-2 border-[#14161A] rounded-[6px] text-[20px]"
          >
            <option value="en-IN">English (India · en-IN)</option>
            <option value="en-US">English (US · en-US)</option>
            <option value="en-GB">English (UK · en-GB)</option>
          </select>
        </div>

        <p className="text-[20px] text-[#4A4F58]">
          Detection mode: Local rules active{backendStatus.geminiConfigured ? ' + Gemini assistant connected' : ' (offline fallback active)'}.
        </p>
      </section>

      <button
        type="button"
        onClick={() => setActiveTab(TABS.LISTEN)}
        className="min-h-[64px] px-6 bg-[#14161A] text-[#F6F3EC] border-2 border-[#14161A] rounded-[6px] font-bold text-[20px]"
      >
        Back to Listen
      </button>
    </div>
  );
}
