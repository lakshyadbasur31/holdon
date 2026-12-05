import React from 'react';
import Layout from './components/Layout';
import TakeoverOverlay from './components/TakeoverOverlay';
import { HoldOnProvider, TABS, useHoldOn } from './context/HoldOnContext';
import ListenPage from './pages/ListenPage';
import ActPage from './pages/ActPage';
import ReceiptPage from './pages/ReceiptPage';
import PracticePage from './pages/PracticePage';
import AboutPrivacyPage from './pages/AboutPrivacyPage';

function TabRouter() {
  const { activeTab } = useHoldOn();

  switch (activeTab) {
    case TABS.LISTEN:
      return <ListenPage />;
    case TABS.ACT:
      return <ActPage />;
    case TABS.RECEIPT:
      return <ReceiptPage />;
    case TABS.PRACTICE:
      return <PracticePage />;
    case TABS.ABOUT:
      return <AboutPrivacyPage />;
    default:
      return <ListenPage />;
  }
}

export default function App() {
  return (
    <HoldOnProvider>
      <Layout>
        <TabRouter />
      </Layout>
      <TakeoverOverlay />
    </HoldOnProvider>
  );
}
