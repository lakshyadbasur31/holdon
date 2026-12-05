import React, { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Circle,
  Copy,
  Edit3,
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

const CALLBACK_STEPS = [
  'Hang up the suspicious call first.',
  'Do NOT call back the number that rang you.',
  'Dial the real saved number or official bank/police number yourself.',
  'Tell a trusted person before taking any action.',
];

export default function TrustedCirclePage() {
  const {
    trustedContacts,
    addTrustedContact,
    updateTrustedContact,
    removeTrustedContact,
    familyCodeword,
    setFamilyCodeword,
    buildFamilyAlertText,
    lastReceipt,
    activityStats,
    prefs,
    updatePrefs,
  } = useHoldOn();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [relation, setRelation] = useState('');
  const [editingId, setEditingId] = useState('');
  const [codewordInput, setCodewordInput] = useState(familyCodeword);
  const [codewordNotice, setCodewordNotice] = useState('');
  const [showAskPrompt, setShowAskPrompt] = useState(false);
  const [copied, setCopied] = useState(false);
  const [checkedCallback, setCheckedCallback] = useState([]);

  const alertMessage = buildFamilyAlertText();

  const handleSaveContact = (e) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;
    if (editingId) {
      updateTrustedContact(editingId, {
        name: name.trim(),
        phone: phone.trim(),
        relation: (relation || 'Family').trim(),
      });
      setEditingId('');
    } else {
      addTrustedContact({ name, phone, relation });
    }
    setName('');
    setPhone('');
    setRelation('');
  };

  const handleSaveCodeword = (e) => {
    e.preventDefault();
    if (!codewordInput.trim()) return;
    setFamilyCodeword(codewordInput);
    setCodewordNotice('Codeword saved locally on this device.');
    setTimeout(() => setCodewordNotice(''), 2500);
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

  const buildFamilyDashboardText = () =>
    `HoldOn Live Authorised Family Summary: ${activityStats.callsChecked} calls checked, ${activityStats.suspiciousCallers} suspicious callers flagged, ${activityStats.interventionsTriggered} safety interventions triggered. No call audio or private messages shared.`;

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
        {/* Saved Trusted Contacts + Callback Checklist */}
        <section className="lg:col-span-6 space-y-5">
          <div className="cyber-card rounded-2xl p-5 space-y-4">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-cyan-300" />
              {editingId ? 'Edit Trusted Contact' : 'Trusted Family Contacts'}
            </h3>

            <form onSubmit={handleSaveContact} className="space-y-3">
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
              <div className="flex flex-wrap gap-2.5">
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
                  {editingId ? 'Save Changes' : 'Save Contact'}
                </button>
                {editingId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId('');
                      setName('');
                      setPhone('');
                      setRelation('');
                    }}
                    className="min-h-[48px] px-3 rounded-xl bg-navy-800 text-slate-300 text-xs"
                  >
                    Cancel
                  </button>
                )}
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
                        onClick={() => {
                          setEditingId(c.id);
                          setName(c.name);
                          setPhone(c.phone);
                          setRelation(c.relation || '');
                        }}
                        aria-label={`Edit ${c.name}`}
                        className="p-2 text-slate-400 hover:text-white"
                      >
                        <Edit3 className="w-4 h-4" />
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
          </div>

          {/* Independent Callback Checklist */}
          <div className="cyber-card rounded-2xl p-5 space-y-3">
            <h3 className="text-base font-bold text-white">Independent Callback Checklist</h3>
            <div className="space-y-2">
              {CALLBACK_STEPS.map((step, i) => {
                const done = checkedCallback.includes(i);
                return (
                  <button
                    key={step}
                    type="button"
                    onClick={() =>
                      setCheckedCallback((prev) =>
                        prev.includes(i) ? prev.filter((x) => x !== i) : [...prev, i]
                      )
                    }
                    className={`w-full text-left p-3 rounded-xl border text-xs flex items-center gap-2.5 ${
                      done
                        ? 'bg-teal-500/15 border-teal-500/40 text-teal-100 line-through'
                        : 'bg-navy-950 border-slate-800 text-slate-200'
                    }`}
                  >
                    {done ? (
                      <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />
                    ) : (
                      <Circle className="w-4 h-4 text-slate-500 shrink-0" />
                    )}
                    <span>{step}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Family Codeword + Alert Sharing + Consent-based Family Dashboard */}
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
                  setCodewordNotice('Codeword cleared from this device.');
                  setTimeout(() => setCodewordNotice(''), 2500);
                }}
                className="min-h-[48px] px-4 rounded-xl bg-navy-800 border border-slate-700 text-slate-200 text-sm"
              >
                Clear
              </button>
            </form>
            {codewordNotice && <p className="text-xs text-teal-300">{codewordNotice}</p>}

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
            <div className="pt-3 border-t border-slate-800 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="text-xs text-slate-300">
                  <div className="font-bold text-white flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-teal-300" />
                    Consent-Based Family Safety Summary
                  </div>
                  <p className="text-slate-400">
                    Shareable high-level counts only—never exposes call audio, transcripts, or private messages.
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

              {prefs.shareFamilySummary && (
                <div className="rounded-xl bg-navy-950 border border-teal-500/35 p-3.5 space-y-2 text-xs">
                  <div className="font-bold text-teal-200">Authorised Family Summary Preview</div>
                  <div className="grid grid-cols-3 gap-2 font-mono text-white">
                    <div>Calls: {activityStats.callsChecked}</div>
                    <div>Flagged: {activityStats.suspiciousCallers}</div>
                    <div>Takeovers: {activityStats.interventionsTriggered}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => shareTextExternally('HoldOn Live Family Safety Summary', buildFamilyDashboardText())}
                    className="px-3 py-1.5 rounded-lg bg-teal-500/20 text-teal-200 font-semibold border border-teal-500/40"
                  >
                    Share Authorised Summary
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
