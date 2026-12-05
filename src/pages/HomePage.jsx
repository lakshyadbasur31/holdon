import React, { useState } from 'react';
import {
  ArrowRight,
  Ban,
  CheckCircle2,
  Link2,
  MessageSquareWarning,
  PhoneCall,
  PhoneIncoming,
  RotateCcw,
  Search,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Users,
  Volume2,
} from 'lucide-react';
import { NAV_PAGES, useHoldOn } from '../context/HoldOnContext';
import { SESSION_STATES } from '../engine/agenticDecisionEngine';
import { UI_STRINGS } from '../data/localization';
import { requestCallScreeningRoleNative, simulateAndroidIncomingCall } from '../services/nativeBridge';

export default function HomePage() {
  const {
    setActivePage,
    prefs,
    updatePrefs,
    sessionState,
    activeCallerReport,
    checkPhoneNumber,
    answerIncomingCall,
    declineAndBlockIncomingCall,
    startSpeakerphoneMonitoring,
    startDemoCall,
    resetSession,
    nativeCaps,
    speakGuidance,
    trustedContacts,
  } = useHoldOn();

  const [numberInput, setNumberInput] = useState('');
  const strings = UI_STRINGS[prefs.uiLang] || UI_STRINGS.en;

  const handleManualCheck = (e) => {
    e.preventDefault();
    if (!numberInput.trim()) return;
    checkPhoneNumber(numberInput.trim(), { isIncomingCall: false });
    setActivePage(NAV_PAGES.CALL_SHIELD);
  };

  const handleIncomingSimulation = (num) => {
    checkPhoneNumber(num, { isIncomingCall: true });
    simulateAndroidIncomingCall(num);
  };

  return (
    <div className="space-y-6">
      {/* Active Incoming Call Screening Card */}
      {sessionState === SESSION_STATES.INCOMING_CALL && activeCallerReport && (
        <section className="rounded-2xl border-2 border-amber-400 bg-amber-500/10 p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-amber-300 text-xs font-bold uppercase tracking-wider">
              <PhoneIncoming className="w-4 h-4" />
              Incoming Call Screened
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-navy-950 border border-amber-400/50 text-white">
              {activeCallerReport.classification}
            </span>
          </div>
          <div className="font-mono text-xl font-bold text-white">
            {activeCallerReport.normalizedNumber || 'Unknown / Withheld Number'}
          </div>
          <p className="text-xs text-slate-200">{activeCallerReport.evidence.join(' ')}</p>
          <div className="flex flex-wrap gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => {
                answerIncomingCall();
                startSpeakerphoneMonitoring();
              }}
              className="px-4 py-2.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-navy-950 font-bold text-xs"
            >
              Answer & Monitor on Speakerphone
            </button>
            <button
              type="button"
              onClick={answerIncomingCall}
              className="px-4 py-2.5 rounded-xl bg-navy-900 border border-slate-600 text-white font-semibold text-xs"
            >
              Open in Call Shield
            </button>
            <button
              type="button"
              onClick={declineAndBlockIncomingCall}
              className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs inline-flex items-center gap-1.5"
            >
              <Ban className="w-3.5 h-3.5" />
              Decline & Block
            </button>
          </div>
        </section>
      )}

      {/* Regional Language Warning Banner */}
      <div className="cyber-card rounded-2xl p-4 border-amber-500/35 bg-amber-500/5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <p className="text-sm text-amber-100 font-medium">{strings.regionalWarning}</p>
        </div>
        {prefs.elderlyMode && (
          <button
            type="button"
            onClick={() => speakGuidance(strings.regionalWarning)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500/20 text-amber-200 text-xs font-bold shrink-0"
          >
            <Volume2 className="w-4 h-4" />
            Read Aloud
          </button>
        )}
      </div>

      {/* Elderly Simplified Mode Panel */}
      {prefs.elderlyMode && (
        <section className="cyber-card-glow rounded-2xl p-6 space-y-4 border-teal-400/50">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-2xl font-bold text-white">Simple Safety Help</h2>
            <button
              type="button"
              onClick={() => updatePrefs({ elderlyMode: false })}
              className="text-xs underline text-cyan-300"
            >
              Exit Simple Mode
            </button>
          </div>
          <p className="text-base text-slate-200">
            Someone pressuring you on a call? Put the phone on speaker and tap the big button below.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                startSpeakerphoneMonitoring();
                setActivePage(NAV_PAGES.CALL_SHIELD);
              }}
              className="min-h-[72px] p-4 rounded-2xl bg-cyan-400 hover:bg-cyan-300 text-navy-950 font-extrabold text-lg flex items-center justify-center gap-3"
            >
              <PhoneCall className="w-6 h-6" />
              Check My Call Now
            </button>
            <button
              type="button"
              onClick={() => setActivePage(NAV_PAGES.TRUSTED_CIRCLE)}
              className="min-h-[72px] p-4 rounded-2xl bg-teal-500/20 hover:bg-teal-500/30 border-2 border-teal-400 text-white font-extrabold text-lg flex items-center justify-center gap-3"
            >
              <Users className="w-6 h-6 text-teal-300" />
              Call Family ({trustedContacts.length})
            </button>
          </div>
        </section>
      )}

      {/* Central Phone-First Protection Workflow */}
      <section className="cyber-card-glow rounded-3xl p-6 md:p-8 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/15 border border-cyan-500/35 text-cyan-300 text-xs font-bold uppercase tracking-wider">
              <Shield className="w-3.5 h-3.5" />
              Phone-First Scam Protection · State: {sessionState}
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              {strings.homeTitle}
            </h1>
            <p className="text-sm sm:text-base text-slate-300 max-w-2xl">
              {strings.homeSubtitle}
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setActivePage(NAV_PAGES.CALL_SHIELD)}
              className="min-h-[52px] px-5 py-3 rounded-xl bg-gradient-to-r from-cyan-400 to-teal-400 hover:from-cyan-300 hover:to-teal-300 text-navy-950 font-bold text-sm inline-flex items-center gap-2"
            >
              <PhoneCall className="w-4 h-4" />
              Open Call Shield
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={startDemoCall}
              className="min-h-[52px] px-5 py-3 rounded-xl bg-navy-800 hover:bg-navy-700 border border-cyan-500/35 text-white font-semibold text-sm inline-flex items-center gap-2"
            >
              Run Demo Call
            </button>
            {sessionState !== SESSION_STATES.IDLE && (
              <button
                type="button"
                onClick={() => resetSession(false)}
                className="min-h-[52px] px-4 py-3 rounded-xl bg-navy-950 border border-slate-700 text-slate-300 text-sm inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-4 h-4" />
                Reset
              </button>
            )}
          </div>
        </div>

        {/* 8-Step Sequence Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2 pt-2">
          {[
            'Incoming Call',
            'Caller ID',
            'Risk Class',
            'Answer',
            'Monitor',
            'Detect',
            'Intervene',
            'Recover',
          ].map((step, i) => (
            <div
              key={step}
              className="rounded-xl bg-navy-950/80 border border-slate-800 p-2.5 text-center"
            >
              <div className="text-[10px] font-mono text-cyan-400">0{i + 1}</div>
              <div className="text-xs font-semibold text-slate-200 mt-0.5">{step}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Native Android Call Screening Status + Manual / Incoming Call Check */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 cyber-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Search className="w-5 h-5 text-cyan-300" />
              Check Any Phone Number
            </h2>
            <span className="text-xs font-mono text-slate-400">Score A · Caller Intelligence</span>
          </div>

          <form onSubmit={handleManualCheck} className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="tel"
              value={numberInput}
              onChange={(e) => setNumberInput(e.target.value)}
              placeholder="Enter phone number (e.g. +91 9999001122)"
              aria-label="Phone number to check"
              className="flex-1 min-h-[48px] rounded-xl bg-navy-950 border border-slate-700 px-3.5 text-sm text-white placeholder:text-slate-500"
            />
            <button
              type="submit"
              className="min-h-[48px] px-5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-navy-950 font-bold text-sm shrink-0"
            >
              Check Number
            </button>
          </form>

          <div className="space-y-2">
            <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider">
              Test Incoming Call Screening Flow
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleIncomingSimulation('+919999001122')}
                className="px-3 py-2 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/40 text-red-200 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <PhoneIncoming className="w-3.5 h-3.5" />
                Incoming High-Risk (+919999001122)
              </button>
              <button
                type="button"
                onClick={() => handleIncomingSimulation('+919123456789')}
                className="px-3 py-2 rounded-xl bg-navy-950 hover:bg-navy-800 border border-slate-700 text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <PhoneIncoming className="w-3.5 h-3.5" />
                Incoming Unknown Number
              </button>
            </div>
          </div>

          {activeCallerReport && (
            <div className="rounded-xl bg-navy-950/90 border border-slate-700 p-3.5 text-xs space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-mono text-white font-bold">
                  Latest Check: {activeCallerReport.normalizedNumber || 'Unknown'}
                </span>
                <span className="font-bold text-cyan-300">{activeCallerReport.classification}</span>
              </div>
              <p className="text-slate-400">{activeCallerReport.evidence[0]}</p>
            </div>
          )}
        </section>

        {/* Android CallScreeningService Role Card */}
        <section className="lg:col-span-5 cyber-card rounded-2xl p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-teal-300" />
                Android Call Screening
              </h2>
              <span
                className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                  nativeCaps.callScreeningRoleHeld
                    ? 'bg-teal-500/15 text-teal-300 border-teal-500/40'
                    : 'bg-slate-800 text-slate-300 border-slate-700'
                }`}
              >
                {nativeCaps.isAndroid
                  ? nativeCaps.callScreeningRoleHeld
                    ? 'Active Role'
                    : 'Role Needed'
                  : 'Web Mode'}
              </span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              {nativeCaps.isAndroid
                ? 'HoldOn Live uses Android CallScreeningService to classify incoming calls before you pick up—without modifying dialer calls illegally.'
                : 'Running in web browser mode. Install the Android APK for native CallScreeningService pre-answer alerts and device Contacts matching.'}
            </p>
          </div>

          {nativeCaps.isAndroid ? (
            <button
              type="button"
              onClick={() => requestCallScreeningRoleNative()}
              className="min-h-[48px] w-full px-4 py-2.5 rounded-xl bg-teal-400 hover:bg-teal-300 text-navy-950 font-bold text-sm inline-flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              {nativeCaps.callScreeningRoleHeld ? 'Call Screening Role Active' : 'Enable Call Screening Role'}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setActivePage(NAV_PAGES.PRIVACY_SETTINGS)}
              className="min-h-[48px] w-full px-4 py-2.5 rounded-xl bg-navy-800 hover:bg-navy-700 border border-slate-700 text-slate-200 font-semibold text-sm"
            >
              Inspect Android Permissions & Setup
            </button>
          )}
        </section>
      </div>

      {/* Quick Feature Tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            page: NAV_PAGES.MESSAGE_SHIELD,
            icon: MessageSquareWarning,
            title: 'Message Shield',
            desc: 'Paste suspicious SMS, KYC, courier, or WhatsApp messages.',
          },
          {
            page: NAV_PAGES.LINK_SCANNER,
            icon: Link2,
            title: 'Link & QR Scanner',
            desc: 'Inspect lookalike URLs, shorteners, and QR codes safely.',
          },
          {
            page: NAV_PAGES.TRUSTED_CIRCLE,
            icon: Users,
            title: 'Trusted Circle',
            desc: 'Family verification protocol, codeword, and SOS alert.',
          },
          {
            page: NAV_PAGES.PRACTICE_LAB,
            icon: Shield,
            title: 'Practice Lab',
            desc: 'Quizzes and 6-turn simulated scammer drill.',
          },
        ].map((tile) => {
          const Icon = tile.icon;
          return (
            <button
              key={tile.page}
              type="button"
              onClick={() => setActivePage(tile.page)}
              className="cyber-card hover:border-cyan-500/40 rounded-2xl p-5 text-left space-y-2 transition"
            >
              <Icon className="w-6 h-6 text-cyan-300" />
              <div className="text-base font-bold text-white">{tile.title}</div>
              <p className="text-xs text-slate-400 leading-relaxed">{tile.desc}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
