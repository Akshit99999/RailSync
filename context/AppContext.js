'use client';

import { createContext, useContext, useMemo, useState, useEffect } from 'react';
import { isAudioEnabled, toggleAudio as toggleAudioUtil, announceTrain } from '@/lib/audio-chime';
import { isUiLanguage, translate } from '@/lib/i18n';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  // Preferred announcement language: 'hi' | 'en' | 'both'
  const [language, setLanguage] = useState('both');

  // Interface language: 'en' | 'hi'. Announcements follow it.
  const [uiLanguage, setUiLanguage] = useState('en');

  // Audio mute/unmute state
  const [audioActive, setAudioActive] = useState(true);

  // Emergency RailMadad modal/drawer state
  const [emergencyDrawerOpen, setEmergencyDrawerOpen] = useState(false);

  // Global Toast Notifications state: Array of { id, message, type, timestamp }
  const [toasts, setToasts] = useState([]);

  // Watchlist (Saved Favorite Trains) - persisted in localStorage
  const [watchlist, setWatchlist] = useState([]);

  // Saved PNRs - persisted in localStorage
  const [savedPnrs, setSavedPnrs] = useState([]);

  // Active PNR lookup state (for deep-linking from Saved PNRs drawer & cards)
  const [activePnrQuery, setActivePnrQuery] = useState('');

  // Recent searches - persisted in localStorage
  const [recentSearches, setRecentSearches] = useState([]);

  // Hydrate non-theme preferences on client mount. Theme lives in ThemeProvider only.
  useEffect(() => {
    try {
      // 1. Audio
      setAudioActive(isAudioEnabled());

      // 2. Language. If no announcement choice is stored, follow the interface language.
      const storedLang = localStorage.getItem('railsync_language');
      const storedUiLang = localStorage.getItem('railsync_ui_language');
      const uiLang = isUiLanguage(storedUiLang) ? storedUiLang : 'en';
      if (isUiLanguage(storedUiLang)) setUiLanguage(uiLang);
      setLanguage(storedLang || (uiLang === 'hi' ? 'both' : 'en'));

      // 3. Watchlist
      const storedWatchlist = localStorage.getItem('railsync_watchlist');
      if (storedWatchlist) {
        setWatchlist(JSON.parse(storedWatchlist));
      } else {
        // Default starter favorites
        setWatchlist([
          { trainNumber: '12952', trainName: 'Tejas Rajdhani Express', origin: 'NDLS', destination: 'MMCT', category: 'Rajdhani' },
          { trainNumber: '22436', trainName: 'Vande Bharat Express', origin: 'NDLS', destination: 'BSB', category: 'Vande Bharat' },
        ]);
      }

      // 4. Saved PNRs
      const storedPnrs = localStorage.getItem('railsync_saved_pnrs');
      if (storedPnrs) setSavedPnrs(JSON.parse(storedPnrs));

      // 5. Recent Searches
      const storedRecent = localStorage.getItem('railsync_recent_searches');
      if (storedRecent) setRecentSearches(JSON.parse(storedRecent));
    } catch (err) {
      console.warn('Storage initialization warning:', err);
    }
  }, []);

  // Keep the document language and announcement language in step with the interface.
  useEffect(() => {
    document.documentElement.setAttribute('lang', uiLanguage);
  }, [uiLanguage]);

  const t = useMemo(() => (key, vars) => translate(uiLanguage, key, vars), [uiLanguage]);

  const changeUiLanguage = (next) => {
    if (!isUiLanguage(next) || next === uiLanguage) return;
    setUiLanguage(next);
    try {
      localStorage.setItem('railsync_ui_language', next);
    } catch {}
    // Announcements follow the switch: Hindi UI speaks Hindi then English.
    const nextAnnouncement = next === 'hi' ? 'both' : 'en';
    setLanguage(nextAnnouncement);
    try {
      localStorage.setItem('railsync_language', nextAnnouncement);
    } catch {}
    addToast(translate(next, 'ui.setTo', { lang: next === 'hi' ? 'हिंदी' : 'English' }), 'info');
  };

  const toggleUiLanguage = () => changeUiLanguage(uiLanguage === 'hi' ? 'en' : 'hi');

  // Language toggle
  const cycleLanguage = () => {
    const next = language === 'hi' ? 'en' : language === 'en' ? 'both' : 'hi';
    setLanguage(next);
    localStorage.setItem('railsync_language', next);
    addToast(`Announcement language set to: ${next.toUpperCase()}`, 'info');
  };

  // Audio toggle
  const toggleAudio = () => {
    const next = toggleAudioUtil();
    setAudioActive(next);
    addToast(next ? 'Station audio announcements enabled' : 'Audio announcements muted', next ? 'success' : 'warning');
    return next;
  };

  // Toast Notification System
  const addToast = (message, type = 'info', duration = 3500) => {
    const id = Date.now() + Math.random().toString(36).substring(2, 6);
    const newToast = { id, message, type };
    setToasts((prev) => [...prev.slice(-4), newToast]); // keep max 5

    setTimeout(() => {
      dismissToast(id);
    }, duration);
  };

  const dismissToast = (id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Watchlist Actions
  const addToWatchlist = (train) => {
    if (!train?.trainNumber) return;
    let wasAdded = false;
    setWatchlist((prev) => {
      if (prev.some((t) => t.trainNumber === train.trainNumber)) return prev;
      wasAdded = true;
      const updated = [train, ...prev];
      localStorage.setItem('railsync_watchlist', JSON.stringify(updated));
      return updated;
    });
    if (wasAdded) addToast(`Train ${train.trainNumber} added to Watchlist`, 'success');
    else addToast(`Train ${train.trainNumber} is already in your Watchlist`, 'info');
  };

  const removeFromWatchlist = (trainNumber) => {
    setWatchlist((prev) => {
      const updated = prev.filter((t) => t.trainNumber !== trainNumber);
      localStorage.setItem('railsync_watchlist', JSON.stringify(updated));
      return updated;
    });
    addToast(`Train ${trainNumber} removed from Watchlist`, 'info');
  };

  const isWatchlisted = (trainNumber) => {
    return watchlist.some((t) => t.trainNumber === trainNumber);
  };

  // Saved PNRs
  const savePnr = (pnrData) => {
    if (!pnrData?.pnrNumber) return;
    setSavedPnrs((prev) => {
      const filtered = prev.filter((p) => p.pnrNumber !== pnrData.pnrNumber);
      const updated = [{ ...pnrData, savedAt: new Date().toISOString() }, ...filtered];
      localStorage.setItem('railsync_saved_pnrs', JSON.stringify(updated));
      return updated;
    });
    addToast(`PNR ${pnrData.pnrNumber} saved to tracker`, 'success');
  };

  const removePnr = (pnrNumber) => {
    setSavedPnrs((prev) => {
      const updated = prev.filter((p) => p.pnrNumber !== pnrNumber);
      localStorage.setItem('railsync_saved_pnrs', JSON.stringify(updated));
      return updated;
    });
    addToast(`PNR ${pnrNumber} removed`, 'info');
  };

  // Recent Searches
  const recordRecentSearch = (item) => {
    setRecentSearches((prev) => {
      const filtered = prev.filter((s) => s.label !== item.label);
      const updated = [item, ...filtered].slice(0, 8);
      localStorage.setItem('railsync_recent_searches', JSON.stringify(updated));
      return updated;
    });
  };

  // Trigger announcement helper
  const triggerTrainAnnouncement = (params) => {
    announceTrain({
      ...params,
      language: language,
    });
    addToast(`Broadcasting announcement for Train ${params.trainNumber || ''}`, 'info');
  };

  return (
    <AppContext.Provider
      value={{
        // Config
        language,
        cycleLanguage,
        uiLanguage,
        setUiLanguage: changeUiLanguage,
        toggleUiLanguage,
        t,
        audioActive,
        toggleAudio,
        // Drawer
        emergencyDrawerOpen,
        setEmergencyDrawerOpen,
        // Notifications
        toasts,
        addToast,
        dismissToast,
        // Watchlist
        watchlist,
        addToWatchlist,
        removeFromWatchlist,
        isWatchlisted,
        // PNRs
        savedPnrs,
        savePnr,
        removePnr,
        activePnrQuery,
        setActivePnrQuery,
        // Searches
        recentSearches,
        recordRecentSearch,
        // Audio Announcements
        triggerTrainAnnouncement,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
