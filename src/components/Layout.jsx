import React from 'react';
import { CheckSquare, FileText, Headphones, ShieldAlert } from 'lucide-react';
import { TABS, useHoldOn } from '../context/HoldOnContext';

const RAIL_ITEMS = [
  { id: TABS.LISTEN, label: 'Listen', icon: Headphones },
  { id: TABS.ACT, label: 'Act', icon: CheckSquare },
  { id: TABS.RECEIPT, label: 'Receipt', icon: FileText },
  { id: TABS.PRACTICE, label: 'Practice', icon: ShieldAlert },
];

export default function Layout({ children }) {
  const { activeTab, setActiveTab, sessionMode, triggerTakeover } = useHoldOn();

  const statusWord =
    sessionMode === 'listening' ? 'Listening' : sessionMode === 'demo' ? 'Demo' : 'Idle';

  return (
    <div className="min-h-screen bg-[#F6F3EC] text-[#14161A] flex flex-col">
      {/* Top Bar */}
      <header
        data-no-print="true"
        className="bg-[#FFFFFF] border-b-2 border-[#14161A] px-4 md:px-6 py-3 flex items-center justify-between gap-3 sticky top-0 z-30"
      >
        <div className="flex items-center gap-4 min-w-0">
          <span className="text-[22px] font-bold tracking-tight text-[#14161A] whitespace-nowrap">
            HoldOn Live
          </span>
          <span
            aria-label="Current status"
            className="text-[18px] font-bold text-[#4A4F58] border-l-2 border-[#14161A] pl-4"
          >
            {statusWord}
          </span>
        </div>

        <button
          type="button"
          onClick={triggerTakeover}
          className="min-h-[52px] md:min-h-[64px] px-5 bg-[#14161A] text-[#F6F3EC] font-bold text-[18px] md:text-[20px] rounded-[6px] border-2 border-[#14161A] hover:bg-[#2A2E36] shrink-0"
        >
          Hang up help
        </button>
      </header>

      {/* Body: Left Rail on Desktop + Main Content */}
      <div className="flex-1 flex flex-col md:flex-row">
        {/* Desktop Left Rail: Exactly 4 items */}
        <nav
          data-no-print="true"
          aria-label="Primary navigation"
          className="hidden md:flex flex-col w-56 shrink-0 bg-[#FFFFFF] border-r-2 border-[#14161A] p-3 gap-2"
        >
          {RAIL_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`min-h-[64px] w-full flex items-center gap-3 px-4 rounded-[6px] border-2 text-left font-bold text-[20px] ${
                  active
                    ? 'bg-[#14161A] text-[#F6F3EC] border-[#14161A]'
                    : 'bg-[#FFFFFF] text-[#14161A] border-[#14161A] hover:bg-[#F6F3EC]'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" strokeWidth={2} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0 pb-24 md:pb-0">
          <main className="flex-1 w-full max-w-4xl mx-auto px-4 md:px-8 py-6">
            {children}
          </main>

          {/* Footer on every screen */}
          <footer
            data-no-print="true"
            className="border-t-2 border-[#14161A] bg-[#FFFFFF] px-4 md:px-8 py-4 text-[18px] text-[#14161A]"
          >
            <div className="max-w-4xl mx-auto flex flex-wrap items-center gap-x-2 gap-y-2">
              <span>Call text is never saved. Helpline</span>
              <a
                href="tel:1930"
                className="font-bold underline underline-offset-4 inline-flex items-center min-h-[48px] px-1"
              >
                1930
              </a>
              <span aria-hidden="true">|</span>
              <a
                href="https://cybercrime.gov.in"
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold underline underline-offset-4 inline-flex items-center min-h-[48px] px-1"
              >
                cybercrime.gov.in
              </a>
              <span aria-hidden="true">|</span>
              <button
                type="button"
                onClick={() => setActiveTab(TABS.ABOUT)}
                className="font-bold underline underline-offset-4 inline-flex items-center min-h-[48px] px-1 text-left"
              >
                About and privacy
              </button>
            </div>
          </footer>
        </div>
      </div>

      {/* Mobile Bottom Tab Bar: Exactly 4 items */}
      <nav
        data-no-print="true"
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#FFFFFF] border-t-2 border-[#14161A] grid grid-cols-4 gap-1 p-1.5"
      >
        {RAIL_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`min-h-[64px] flex flex-col items-center justify-center gap-1 rounded-[6px] border-2 text-[16px] font-bold ${
                active
                  ? 'bg-[#14161A] text-[#F6F3EC] border-[#14161A]'
                  : 'bg-[#FFFFFF] text-[#14161A] border-transparent'
              }`}
            >
              <Icon className="w-5 h-5 shrink-0" strokeWidth={2} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
