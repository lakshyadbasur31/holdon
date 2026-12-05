import React, { useState } from 'react';
import {
  Check,
  Copy,
  MessageCircle,
  PhoneCall,
  Share2,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { useHoldOn } from '../context/HoldOnContext';
import { dialPhoneNumber, shareTextExternally } from '../services/nativeBridge';

const FAMILY_PROTOCOL = [
  '1. Do not trust an incoming caller merely because they claim to be a relative.',
  '2. End the suspicious call.',
  '3. Independently call the saved number in your contacts.',
  '4. Ask for the pre-agreed family codeword when appropriate.',
  '5. Contact another trusted family member if uncertainty remains.',
];

export default function TrustedCirclePage() {
  const {
    trustedContacts,
    addTrustedContact,
    removeTrustedContact,
    familyCodeword,
    setFamilyCodeword,
    buildFamilyAlertText,
    lastReceipt,
    prefs,
    updatePrefs,
  } = useHoldOn();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [relation, setRelation] = useState('');
  const [codewordInput, setCodewordInput] = useState(familyCodeword);
  const [showAskPrompt, setShowAskPrompt] = useState(false);
  const [copied, setCopied] = useState(false);

  const alertMessage = buildFamilyAlertText();

  const handleAddContact = (e) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;
    addTrustedContact({ name, phone, relation });
    setName('');
    setPhone('');
    setRelation('');
  };

  const handleSaveCodeword = (e) => {
    e.preventDefault();
    setFamilyCodeword(codewordInput);
  };

  const handleShareSummary = () => {
    const summaryText = lastReceipt
      ? `HoldOn Live Safety Summary (${lastReceipt.dateTime}): Caller ${lastReceipt.callerNumber} (${lastReceipt.callerClassification}), Conversation Risk ${lastReceipt.conversationRiskScore.toFixed(1)}/10, Tactics: ${lastReceipt.tacticsDetected.join(', ') || 'None'}.`
      : alertMessage;

    const shared = shareTextExternally('HoldOn Live Safety Summary', summaryText);
    if (!shared) {
      navigator.clipboard?.writeText(summaryText).catch(() => {});
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="space-y-6">
      {/* Family Emergency Verification Protocol */}
      <section className="cyber-card-glow rounded-2xl p-5 md:p-6 space-y-3">
        <div className="flex items-center gap-2 text-cyan-300 text-xs font-bold uppercase tracking-wider">
          <Users className="w-4 h-4" />
          Family Emergency Verification Protocol
        </div>
        <h2 className="text-xl font-bold text-white">Verify Before You Help Any “Relative”</h2>
        <ol className="space-y-1.5 text-sm text-slate-200">
          {FAMILY_PROTOCOL.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Saved Trusted Contacts */}
        <section className="lg:col-span-6 cyber-card rounded-2xl p-5 space-y-4">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-cyan-300" />
            Trusted Family Contacts
          </h3>

          <form onSubmit={handleAddContact} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Name (e.g. Priya)"
                className="min-h-[48px] rounded-xl bg-navy-950 border border-slate-700 px-3 text-sm text-white"
              />
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Verified phone (+91...)"
                className="min-h-[48px] rounded-xl bg-navy-950 border border-slate-700 px-3 text-sm text-white"
              />
            </div>
            <div className="flex gap-2.5">
              <input
                type="text"
                value={relation}
                onChange={(e) => setRelation(e.target.value)}
                placeholder="Relation (e.g. Daughter, Spouse)"
                className="flex-1 min-h-[48px] rounded-xl bg-navy-950 border border-slate-700 px-3 text-sm text-white"
              />
              <button
                type="submit"
                className="min-h-[48px] px-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-navy-950 font-bold text-sm"
              >
                Save Contact
              </button>
            </div>
          </form>

          <div className="space-y-2">
            {trustedContacts.length === 0 ? (
              <p className="text-xs text-slate-400">No trusted contacts saved yet.</p>
            ) : (
              trustedContacts.map((c) => (
                <div
                  key={c.id}
                  className="rounded-xl bg-navy-950 border border-slate-800 p-3 flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="text-sm font-bold text-white">
                      {c.name} <span className="text-xs text-slate-400">({c.relation})</span>
                    </div>
                    <div className="font-mono text-xs text-cyan-300">{c.phone}</div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => dialPhoneNumber(c.phone)}
                      className="px-3 py-1.5 rounded-lg bg-teal-500/20 text-teal-200 text-xs font-bold inline-flex items-center gap-1"
                    >
                      <PhoneCall className="w-3.5 h-3.5" />
                      Call
                    </button>
                    <button
                      type="button"
                      onClick={() => removeTrustedContact(c.id)}
                      aria-label={`Remove ${c.name}`}
                      className="p-2 text-slate-400 hover:text-red-400"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Family Codeword + Alert Sharing + Consent-based Family Summary */}
        <section className="lg:col-span-6 space-y-5">
          <div className="cyber-card rounded-2xl p-5 space-y-3">
            <h3 className="text-lg font-bold text-white">Agreed Family Codeword</h3>
            <p className="text-xs text-slate-400">
              Stored locally on this device only. Supplementary verification—not guaranteed authentication.
            </p>
            {familyCodeword && (
              <div className="rounded-xl bg-navy-950 border border-cyan-500/35 px-3.5 py-2 text-sm text-cyan-200 font-bold">
                Active Codeword: {familyCodeword}
              </div>
            )}
            <form onSubmit={handleSaveCodeword} className="flex flex-wrap gap-2">
              <input
                type="text"
                value={codewordInput}
                onChange={(e) => setCodewordInput(e.target.value)}
                placeholder="Set secret word"
                className="flex-1 min-h-[48px] rounded-xl bg-navy-950 border border-slate-700 px-3 text-sm text-white"
              />
              <button
                type="submit"
                className="min-h-[48px] px-4 rounded-xl bg-cyan-500 text-navy-950 font-bold text-sm"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => {
                  setFamilyCodeword('');
                  setCodewordInput('');
                }}
                className="min-h-[48px] px-4 rounded-xl bg-navy-800 border border-slate-700 text-slate-200 text-sm"
              >
                Clear
              </button>
            </form>

            <button
              type="button"
              onClick={() => setShowAskPrompt((v) => !v)}
              className="text-xs font-semibold text-cyan-300 underline"
            >
              Ask the caller for the codeword
            </button>
            {showAskPrompt && (
              <div className="rounded-xl bg-navy-950 border border-slate-700 p-3 text-xs text-slate-200 space-y-1">
                <p className="font-bold">Say: “Before I do anything, tell me our family codeword.”</p>
                <p className="text-amber-200">
                  If they refuse, stall, or make excuses, hang up and call your relative’s saved number independently.
                </p>
              </div>
            )}
          </div>

          <div className="cyber-card rounded-2xl p-5 space-y-3">
            <h3 className="text-lg font-bold text-white">WhatsApp Family Alert & Summary Share</h3>
            <p className="text-xs text-slate-300 bg-navy-950 border border-slate-800 rounded-xl p-3">
              {alertMessage}
            </p>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() =>
                  window.open(`https://wa.me/?text=${encodeURIComponent(alertMessage)}`, '_blank', 'noopener,noreferrer')
                }
                className="min-h-[48px] px-4 py-2 rounded-xl bg-teal-400 hover:bg-teal-300 text-navy-950 font-bold text-sm inline-flex items-center gap-2"
              >
                <MessageCircle className="w-4 h-4" />
                WhatsApp Alert
              </button>
              <button
                type="button"
                onClick={handleShareSummary}
                className="min-h-[48px] px-4 py-2 rounded-xl bg-navy-800 hover:bg-navy-700 border border-slate-700 text-white font-semibold text-sm inline-flex items-center gap-2"
              >
                {copied ? <Check className="w-4 h-4 text-teal-400" /> : <Share2 className="w-4 h-4" />}
                {copied ? 'Summary Copied' : 'Share Summary'}
              </button>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(alertMessage).catch(() => {});
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }}
                className="min-h-[48px] px-4 py-2 rounded-xl bg-navy-950 border border-slate-700 text-slate-200 text-sm inline-flex items-center gap-1.5"
              >
                <Copy className="w-4 h-4" />
                Copy
              </button>
            </div>

            {/* Consent-based Family Dashboard Summary */}
            <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-3">
              <div className="text-xs text-slate-300">
                <div className="font-bold text-white flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-teal-300" />
                  Consent-Based Family Safety Summary
                </div>
                <p className="text-slate-400">
                  Only shares high-level alert counts when you explicitly tap Share—never exposes call audio or private messages.
                </p>
              </div>
              <button
                type="button"
                onClick={() => updatePrefs({ shareFamilySummary: !prefs.shareFamilySummary })}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border shrink-0 ${
                  prefs.shareFamilySummary
                    ? 'bg-teal-500/20 border-teal-400 text-teal-200'
                    : 'bg-navy-950 border-slate-700 text-slate-400'
                }`}
              >
                {prefs.shareFamilySummary ? 'Enabled' : 'Off'}
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
