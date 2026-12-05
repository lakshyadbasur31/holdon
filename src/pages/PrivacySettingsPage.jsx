import React, { useState } from 'react';
import {
  CheckCircle2,
  LockKeyhole,
  RefreshCw,
  Shield,
  Trash2,
} from 'lucide-react';
import { useHoldOn } from '../context/HoldOnContext';
import { LANGUAGES } from '../data/localization';
import {
  requestCallScreeningRoleNative,
  requestNativePermissions,
} from '../services/nativeBridge';

export default function PrivacySettingsPage() {
  const {
    prefs,
    updatePrefs,
    sessionState,
    nativeCaps,
    refreshNativeStatus,
    backendStatus,
    resetSession,
    wipeAllData,
  } = useHoldOn();

  const [notice, setNotice] = useState('');

  return (
    <div className="space-y-6">
      <section className="cyber-card-glow rounded-2xl p-5 md:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-cyan-300 text-xs font-bold uppercase tracking-wider">
              <LockKeyhole className="w-4 h-4" />
              Privacy & Security Guardian
            </div>
            <h2 className="text-xl font-bold text-white">Permissions, Retention & Disclosures</h2>
          </div>
          <button
            type="button"
            onClick={refreshNativeStatus}
            className="px-3.5 py-2 rounded-xl bg-navy-800 border border-slate-700 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh Status
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="rounded-xl bg-navy-950 border border-slate-800 p-3.5">
            <div className="text-slate-400">Call Screening Role</div>
            <div className="font-bold text-white mt-0.5">
              {nativeCaps.isAndroid
                ? nativeCaps.callScreeningRoleHeld
                  ? 'Granted'
                  : 'Not Granted'
                : 'Android App Only'}
            </div>
          </div>
          <div className="rounded-xl bg-navy-950 border border-slate-800 p-3.5">
            <div className="text-slate-400">Contacts Permission</div>
            <div className="font-bold text-white mt-0.5 capitalize">{nativeCaps.contactsPermission}</div>
          </div>
          <div className="rounded-xl bg-navy-950 border border-slate-800 p-3.5">
            <div className="text-slate-400">Microphone Status</div>
            <div className="font-bold text-white mt-0.5 capitalize">{nativeCaps.micPermission}</div>
          </div>
          <div className="rounded-xl bg-navy-950 border border-slate-800 p-3.5">
            <div className="text-slate-400">Current Session State</div>
            <div className="font-mono font-bold text-cyan-300 mt-0.5">{sessionState}</div>
          </div>
        </div>

        {nativeCaps.isAndroid && (
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => requestCallScreeningRoleNative()}
              className="px-4 py-2.5 rounded-xl bg-teal-400 text-navy-950 font-bold text-xs"
            >
              Request Android Call Screening Role
            </button>
            <button
              type="button"
              onClick={() => requestNativePermissions()}
              className="px-4 py-2.5 rounded-xl bg-cyan-500 text-navy-950 font-bold text-xs"
            >
              Request Contacts / Mic / Notification Permissions
            </button>
          </div>
        )}
      </section>

      <section className="cyber-card rounded-2xl p-5 md:p-6 space-y-4">
        <h3 className="text-lg font-bold text-white">Safety & Data-Retention Controls</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
          <div className="rounded-xl bg-navy-950 border border-slate-800 p-4 flex items-center justify-between gap-3">
            <div>
              <div className="font-bold text-white">Elderly & Family Safety Mode</div>
              <div className="text-xs text-slate-400">Larger buttons, simplified screens, and optional voice guidance.</div>
            </div>
            <button
              type="button"
              onClick={() => updatePrefs({ elderlyMode: !prefs.elderlyMode })}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border ${
                prefs.elderlyMode ? 'bg-teal-500/20 border-teal-400 text-teal-200' : 'border-slate-700 text-slate-400'
              }`}
            >
              {prefs.elderlyMode ? 'ON' : 'OFF'}
            </button>
          </div>

          <div className="rounded-xl bg-navy-950 border border-slate-800 p-4 flex items-center justify-between gap-3">
            <div>
              <div className="font-bold text-white">Auto-Trigger HANG UP Takeover</div>
              <div className="text-xs text-slate-400">Open full-screen intervention automatically on hard-stop or critical risk.</div>
            </div>
            <button
              type="button"
              onClick={() => updatePrefs({ autoTakeover: !prefs.autoTakeover })}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border ${
                prefs.autoTakeover ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200' : 'border-slate-700 text-slate-400'
              }`}
            >
              {prefs.autoTakeover ? 'ON' : 'OFF'}
            </button>
          </div>

          <div className="rounded-xl bg-navy-950 border border-slate-800 p-4 flex items-center justify-between gap-3">
            <div>
              <div className="font-bold text-white">Optional Gemini AI Context</div>
              <div className="text-xs text-slate-400">
                Redacts numeric codes before sending to backend ({backendStatus.geminiConfigured ? 'Ready' : 'No API key'}).
              </div>
            </div>
            <button
              type="button"
              onClick={() => updatePrefs({ optionalAiEnabled: !prefs.optionalAiEnabled })}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border ${
                prefs.optionalAiEnabled ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200' : 'border-slate-700 text-slate-400'
              }`}
            >
              {prefs.optionalAiEnabled ? 'ON' : 'OFF'}
            </button>
          </div>

          <div className="rounded-xl bg-navy-950 border border-slate-800 p-4 flex items-center justify-between gap-3">
            <div>
              <div className="font-bold text-white">Keep Local Number-Check History</div>
              <div className="text-xs text-slate-400">Stores checked phone numbers (never call transcripts or audio).</div>
            </div>
            <button
              type="button"
              onClick={() => updatePrefs({ retainNumberHistory: !prefs.retainNumberHistory })}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border ${
                prefs.retainNumberHistory ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200' : 'border-slate-700 text-slate-400'
              }`}
            >
              {prefs.retainNumberHistory ? 'ON' : 'OFF'}
            </button>
          </div>

          <div className="rounded-xl bg-navy-950 border border-slate-800 p-4 flex items-center justify-between gap-3 md:col-span-2">
            <div>
              <div className="font-bold text-white">Language & Speech Accent</div>
              <div className="text-xs text-slate-400">English, Hindi, Hinglish, or Kannada.</div>
            </div>
            <select
              value={prefs.uiLang}
              onChange={(e) => {
                const chosen = LANGUAGES.find((l) => l.id === e.target.value);
                updatePrefs({ uiLang: e.target.value, speechLang: chosen?.speechLang || 'en-IN' });
              }}
              className="rounded-xl bg-navy-900 border border-slate-700 px-3 py-1.5 text-xs text-white"
            >
              {LANGUAGES.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      <section className="cyber-card rounded-2xl p-5 space-y-2 text-xs text-slate-300 leading-relaxed">
        <div className="font-bold text-white text-sm flex items-center gap-2">
          <Shield className="w-4 h-4 text-cyan-300" />
          Honest Speech & Privacy Disclosures
        </div>
        <p>• <strong>External Speech Services:</strong> Browser Web Speech API and Android system speech recognition may route audio to platform speech servers (e.g. Google) depending on device OS settings. HoldOn Live never records or stores raw audio files itself.</p>
        <p>• <strong>Cellular Audio Restriction:</strong> Android restricts third-party apps from capturing both sides of standard cellular calls. Live monitoring requires explicit user activation on speakerphone.</p>
        <p>• <strong>API Keys:</strong> Gemini API keys stay strictly on the Express/Vercel backend and are never embedded in React or Android APK code.</p>
      </section>

      <section className="cyber-card rounded-2xl p-5 border-red-500/35 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="font-bold text-white text-sm">Session & Data Deletion</div>
          <div className="text-xs text-slate-400">Clear active session transcript or erase all locally saved preferences and lists.</div>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => {
              resetSession(false);
              setNotice('Active session transcript cleared from memory.');
            }}
            className="px-4 py-2 rounded-xl bg-navy-800 border border-slate-700 text-xs font-semibold text-white inline-flex items-center gap-1.5"
          >
            <Trash2 className="w-4 h-4 text-amber-300" />
            Delete Session Transcript
          </button>
          <button
            type="button"
            onClick={() => {
              wipeAllData();
              setNotice('All local data, history, blocklist, codeword, and stats wiped.');
            }}
            className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-xs font-bold text-white inline-flex items-center gap-1.5"
          >
            <Trash2 className="w-4 h-4" />
            Wipe All Local Data
          </button>
        </div>
      </section>

      {notice && (
        <div className="rounded-xl bg-teal-500/15 border border-teal-500/40 px-4 py-3 text-xs text-teal-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-teal-400" />
          {notice}
        </div>
      )}
    </div>
  );
}
