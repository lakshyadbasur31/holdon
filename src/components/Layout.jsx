import React, { useState } from 'react';
import {
  Activity,
  BarChart3,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Globe,
  Home,
  LifeBuoy,
  Link2,
  LockKeyhole,
  Menu,
  MessageSquareWarning,
  PhoneCall,
  Shield,
  ShieldAlert,
  Users,
  X,
} from 'lucide-react';
import { NAV_PAGES, useHoldOn } from '../context/HoldOnContext';
import { LANGUAGES, UI_STRINGS } from '../data/localization';

export default function Layout({ children }) {
  const {
    activePage,
    setActivePage,
    prefs,
    updatePrefs,
    sessionState,
    isMonitoringActive,
    conversationAnalysis,
    triggerManualTakeover,
  } = useHoldOn();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileDrawer, setMobileDrawer] = useState(false);

  const strings = UI_STRINGS[prefs.uiLang] || UI_STRINGS.en;

  const navItems = [
    { id: NAV_PAGES.HOME, label: strings.navHome, icon: Home },
    { id: NAV_PAGES.CALL_SHIELD, label: strings.navCallShield, icon: PhoneCall },
    { id: NAV_PAGES.MESSAGE_SHIELD, label: strings.navMessageShield, icon: MessageSquareWarning },
    { id: NAV_PAGES.LINK_SCANNER, label: strings.navLinkScanner, icon: Link2 },
    { id: NAV_PAGES.TRUSTED_CIRCLE, label: strings.navTrustedCircle, icon: Users },
    { id: NAV_PAGES.RECOVERY, label: strings.navRecovery, icon: LifeBuoy },
    { id: NAV_PAGES.PRACTICE_LAB, label: strings.navPracticeLab, icon: BookOpen },
    { id: NAV_PAGES.ACTIVITY, label: strings.navActivity, icon: BarChart3 },
    { id: NAV_PAGES.PRIVACY_SETTINGS, label: strings.navPrivacy, icon: LockKeyhole },
  ];

  const currentNav = navItems.find((n) => n.id === activePage) || navItems[0];

  const mobileQuick = [
    navItems[0], // Home
    navItems[1], // Call Shield
    navItems[2], // Message Shield
    navItems[3], // Link Scanner
  ];

  return (
    <div
      className={`min-h-screen bg-[#050914] text-slate-100 flex ${
        prefs.elderlyMode ? 'text-[18px] md:text-[19px]' : ''
      }`}
    >
      {/* Desktop Left Sidebar */}
      <aside
        data-no-print="true"
        className={`hidden lg:flex flex-col border-r border-slate-800/80 bg-[#070D1C] sticky top-0 h-screen shrink-0 transition-all duration-200 ${
          collapsed ? 'w-20' : 'w-64'
        }`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-slate-800/80">
          <button
            type="button"
            onClick={() => setActivePage(NAV_PAGES.HOME)}
            className="flex items-center gap-2.5 text-left overflow-hidden"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-400 to-teal-500 flex items-center justify-center text-navy-950 shrink-0">
              <Shield className="w-5 h-5 stroke-[2.4]" />
            </div>
            {!collapsed && (
              <div>
                <div className="font-bold text-sm tracking-tight text-white">HOLDON LIVE</div>
                <div className="text-[10px] uppercase tracking-wider text-cyan-400">
                  Android Fraud Shield
                </div>
              </div>
            )}
          </button>

          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label="Toggle sidebar"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        <nav aria-label="Primary navigation" className="flex-1 overflow-y-auto py-3 px-2.5 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActivePage(item.id)}
                aria-current={active ? 'page' : undefined}
                title={collapsed ? item.label : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition ${
                  active
                    ? 'bg-cyan-500/15 text-cyan-200 border border-cyan-500/35'
                    : 'text-slate-300 hover:bg-slate-800/70 hover:text-white border border-transparent'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-cyan-300' : 'text-slate-400'}`} />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-800/80 space-y-2">
          <button
            type="button"
            onClick={() => updatePrefs({ elderlyMode: !prefs.elderlyMode })}
            className={`w-full py-2 px-3 rounded-xl text-xs font-semibold border transition ${
              prefs.elderlyMode
                ? 'bg-teal-500/20 border-teal-400/50 text-teal-200'
                : 'bg-navy-900 border-slate-700 text-slate-300 hover:text-white'
            }`}
          >
            {collapsed ? 'Senior' : prefs.elderlyMode ? strings.elderlyModeOn : strings.elderlyModeOff}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 lg:pb-0">
        {/* Top Bar */}
        <header
          data-no-print="true"
          className="h-16 px-4 md:px-6 border-b border-slate-800/80 bg-[#070D1C]/95 sticky top-0 z-30 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileDrawer(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg bg-slate-800 text-slate-200 hover:bg-slate-700"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="text-base md:text-lg font-bold text-white truncate">{currentNav.label}</div>
              <div className="hidden sm:block text-[11px] text-slate-400 truncate">{strings.tagline}</div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Session state pill */}
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono border border-slate-700 bg-navy-950 text-slate-300">
              <Activity className="w-3.5 h-3.5 text-cyan-400" />
              {sessionState}
              {isMonitoringActive ? ` · ${conversationAnalysis.risk_score.toFixed(1)}/10` : ''}
            </span>

            {/* Language Selector */}
            <div className="hidden md:flex items-center gap-1 bg-navy-950 border border-slate-700 rounded-xl px-2 py-1">
              <Globe className="w-3.5 h-3.5 text-cyan-400" />
              <select
                aria-label="Interface language"
                value={prefs.uiLang}
                onChange={(e) => {
                  const chosen = LANGUAGES.find((l) => l.id === e.target.value);
                  updatePrefs({
                    uiLang: e.target.value,
                    speechLang: chosen?.speechLang || 'en-IN',
                  });
                }}
                className="bg-transparent text-xs text-slate-200 focus:outline-none"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.id} value={l.id} className="bg-navy-900">
                    {l.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Single Emergency Hang Up Help button */}
            <button
              type="button"
              onClick={triggerManualTakeover}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs md:text-sm font-bold transition"
            >
              <ShieldAlert className="w-4 h-4" />
              <span>{strings.hangUpBtn}</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>

        {/* Persistent Footer */}
        <footer
          data-no-print="true"
          className="border-t border-slate-800/80 bg-[#070D1C] px-4 md:px-8 py-4 text-xs text-slate-400"
        >
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
            <span>HoldOn Live · Call audio is never recorded; transcripts stay in memory unless you export a summary.</span>
            <div className="flex items-center gap-4">
              <a href="tel:1930" className="text-cyan-300 hover:underline font-semibold">
                Helpline 1930
              </a>
              <a
                href="https://cybercrime.gov.in"
                target="_blank"
                rel="noopener noreferrer"
                className="text-cyan-300 hover:underline font-semibold"
              >
                cybercrime.gov.in
              </a>
              <button
                type="button"
                onClick={() => setActivePage(NAV_PAGES.PRIVACY_SETTINGS)}
                className="text-slate-300 hover:text-white underline"
              >
                Privacy & Settings
              </button>
            </div>
          </div>
        </footer>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        data-no-print="true"
        aria-label="Mobile quick navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#070D1C]/95 border-t border-slate-800 px-1.5 py-1.5 grid grid-cols-5 gap-1"
      >
        {mobileQuick.map((item) => {
          const Icon = item.icon;
          const active = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActivePage(item.id)}
              className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-xl text-[11px] font-semibold ${
                active ? 'bg-cyan-500/15 text-cyan-300' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Icon className="w-5 h-5 mb-0.5" />
              <span className="truncate max-w-full">{item.label.split(' ')[0]}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileDrawer(true)}
          className="flex flex-col items-center justify-center py-1.5 px-1 rounded-xl text-[11px] font-semibold text-slate-400 hover:text-white"
        >
          <Menu className="w-5 h-5 mb-0.5" />
          <span>More</span>
        </button>
      </nav>

      {/* Mobile Drawer */}
      {mobileDrawer && (
        <div data-no-print="true" className="lg:hidden fixed inset-0 z-50 bg-black/75 flex">
          <div className="w-80 max-w-[85vw] bg-[#070D1C] border-r border-slate-800 h-full flex flex-col">
            <div className="h-16 px-4 flex items-center justify-between border-b border-slate-800">
              <span className="font-bold text-white">HOLDON LIVE</span>
              <button
                type="button"
                onClick={() => setMobileDrawer(false)}
                aria-label="Close navigation menu"
                className="p-2 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActivePage(item.id);
                      setMobileDrawer(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-semibold ${
                      active ? 'bg-cyan-500/15 text-cyan-200 border border-cyan-500/35' : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-4 h-4 text-cyan-400" />
                    <span>{item.label}</span>
                  </button>
                );
              })}

              <div className="pt-3 mt-3 border-t border-slate-800 space-y-2">
                <button
                  type="button"
                  onClick={() => updatePrefs({ elderlyMode: !prefs.elderlyMode })}
                  className="w-full py-2.5 px-3 rounded-xl text-xs font-semibold border border-slate-700 bg-navy-900 text-slate-200"
                >
                  {prefs.elderlyMode ? strings.elderlyModeOn : strings.elderlyModeOff}
                </button>
                <select
                  aria-label="Mobile interface language"
                  value={prefs.uiLang}
                  onChange={(e) => {
                    const chosen = LANGUAGES.find((l) => l.id === e.target.value);
                    updatePrefs({
                      uiLang: e.target.value,
                      speechLang: chosen?.speechLang || 'en-IN',
                    });
                  }}
                  className="w-full py-2.5 px-3 rounded-xl text-xs bg-navy-950 border border-slate-700 text-slate-200"
                >
                  {LANGUAGES.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
          <div className="flex-1" onClick={() => setMobileDrawer(false)} />
        </div>
      )}
    </div>
  );
}
