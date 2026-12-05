import React from 'react';
import Layout from './components/Layout';
import TakeoverOverlay from './components/TakeoverOverlay';
import { HoldOnProvider, NAV_PAGES, useHoldOn } from './context/HoldOnContext';
import HomePage from './pages/HomePage';
import CallShieldPage from './pages/CallShieldPage';
import MessageShieldPage from './pages/MessageShieldPage';
import LinkScannerPage from './pages/LinkScannerPage';
import TrustedCirclePage from './pages/TrustedCirclePage';
import RecoveryPage from './pages/RecoveryPage';
import PracticeLabPage from './pages/PracticeLabPage';
import ActivityPage from './pages/ActivityPage';
import PrivacySettingsPage from './pages/PrivacySettingsPage';

function PageRouter() {
  const { activePage } = useHoldOn();

  switch (activePage) {
    case NAV_PAGES.HOME:
      return <HomePage />;
    case NAV_PAGES.CALL_SHIELD:
      return <CallShieldPage />;
    case NAV_PAGES.MESSAGE_SHIELD:
      return <MessageShieldPage />;
    case NAV_PAGES.LINK_SCANNER:
      return <LinkScannerPage />;
    case NAV_PAGES.TRUSTED_CIRCLE:
      return <TrustedCirclePage />;
    case NAV_PAGES.RECOVERY:
      return <RecoveryPage />;
    case NAV_PAGES.PRACTICE_LAB:
      return <PracticeLabPage />;
    case NAV_PAGES.ACTIVITY:
      return <ActivityPage />;
    case NAV_PAGES.PRIVACY_SETTINGS:
      return <PrivacySettingsPage />;
    default:
      return <HomePage />;
  }
}

export default function App() {
  return (
    <HoldOnProvider>
      <Layout>
        <PageRouter />
      </Layout>
      <TakeoverOverlay />
    </HoldOnProvider>
  );
}
