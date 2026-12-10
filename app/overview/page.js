'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import OverviewPage from '@/components/OverviewPage';
import SearchSection from '@/components/SearchSection';
import LiveTracker from '@/components/LiveTracker';
import StationBoard from '@/components/StationBoard';
import PnrSection from '@/components/PnrSection';
import FareCalculator from '@/components/FareCalculator';
import ApiKeyModal from '@/components/ApiKeyModal';
import CartDrawer from '@/components/CartDrawer';
import EmergencyDrawer from '@/components/EmergencyDrawer';
import ToastContainer from '@/components/ToastContainer';
import RailwayScene3D from '@/components/RailwayScene3D';

const TABS = ['home', 'search', 'live', 'station-board', 'pnr', 'fare-calculator'];

export default function Overview() {
  const [activeTab, setActiveTab] = useState('home');
  const [activeTrainNumber, setActiveTrainNumber] = useState('12952');
  const [isApiKeyModalOpen, setIsApiKeyModalOpen] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get('tab');
    const trainParam = params.get('train');

    if (tabParam === 'dashboard') {
      window.location.replace('/operations');
      return undefined;
    }

    if (tabParam && TABS.includes(tabParam)) setActiveTab(tabParam);
    if (trainParam && /^\d{5}$/.test(trainParam)) setActiveTrainNumber(trainParam);

    const handlePopState = () => {
      const p = new URLSearchParams(window.location.search);
      const t = p.get('tab');
      const train = p.get('train');
      setActiveTab(t && TABS.includes(t) ? t : 'home');
      if (train && /^\d{5}$/.test(train)) setActiveTrainNumber(train);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const handleTabChange = (tab, trainNum) => {
    setActiveTab(tab);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('tab', tab);
      if (trainNum) url.searchParams.set('train', trainNum);
      else if (tab !== 'live') url.searchParams.delete('train');
      window.history.pushState({}, '', url);
    }
  };

  const handleTrackTrain = (trainNumber) => {
    setActiveTrainNumber(trainNumber);
    handleTabChange('live', trainNumber);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="app-shell min-h-screen flex flex-col text-slate-900 dark:text-zinc-100 relative">
      <RailwayScene3D />
      <Navbar
        activeTab={activeTab}
        setActiveTab={handleTabChange}
        onOpenApiKeyModal={() => setIsApiKeyModalOpen(true)}
        onTrackTrain={handleTrackTrain}
      />

      <main key={activeTab} className="app-main-transition flex-1 w-full max-w-[1440px] mx-auto px-4 py-7 sm:px-6 sm:py-10">
        {activeTab === 'home' && (
          <OverviewPage onNavigate={handleTabChange} onTrackTrain={handleTrackTrain} />
        )}

        {activeTab === 'search' && <SearchSection onTrackTrain={handleTrackTrain} />}

        {activeTab === 'live' && (
          <LiveTracker
            initialTrainNumber={activeTrainNumber}
            onSwitchToSearch={() => handleTabChange('search')}
          />
        )}

        {activeTab === 'station-board' && <StationBoard onTrackTrain={handleTrackTrain} />}

        {activeTab === 'pnr' && <PnrSection />}

        {activeTab === 'fare-calculator' && <FareCalculator onBookTicket={handleTrackTrain} />}
      </main>

      <CartDrawer />
      <EmergencyDrawer />
      <ToastContainer />
      <ApiKeyModal isOpen={isApiKeyModalOpen} onClose={() => setIsApiKeyModalOpen(false)} />

      <footer className="app-footer">
        <div className="app-footer-inner">
          <span>RailSync</span>
          <span>Railway information and journey tools</span>
          <span>Demonstration project · verify journey details with the official source</span>
          <Link href="/">Brand home</Link>
        </div>
      </footer>
    </div>
  );
}
