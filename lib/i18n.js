// Interface language dictionary. Only the shared chrome, the brand home,
// the RailSync navigation, and the RailCare tab names use these keys.
// Long content (tool results, RailCare records, articles, admin) stays English.

export const UI_LANGUAGES = ['en', 'hi'];

const EN = {
  'nav.overview': 'Overview',
  'nav.brandHome': 'Brand home',
  'nav.welcome': 'Welcome',
  'nav.findTrains': 'Find trains',
  'nav.live': 'Running status',
  'nav.stationBoard': 'Station board',
  'nav.pnr': 'PNR status',
  'nav.fares': 'Fares',
  'nav.railcare': 'RailCare',
  'nav.operations': 'Operations',
  'nav.admin': 'Admin',
  'nav.review': 'Review',
  'nav.careAdmin': 'Care admin',
  'nav.signIn': 'Sign in',
  'nav.account': 'Account',

  'header.sampleData': 'Sample data',
  'header.providerKeySet': 'Provider key set',
  'header.sample': 'Sample',
  'header.keySet': 'Key set',
  'header.savedItems': 'Saved items',
  'header.cart': 'Journey cart',
  'header.help': 'Help',
  'header.muteAnnouncements': 'Mute railway announcements',
  'header.enableAnnouncements': 'Enable railway announcements',
  'header.muteShort': 'Mute announcements',
  'header.enableShort': 'Enable announcements',
  'header.announcements': 'Announcements',

  'ui.switchToHindi': 'Switch the interface to Hindi',
  'ui.switchToEnglish': 'Switch the interface to English',
  'ui.hindiShort': 'हिं',
  'ui.englishShort': 'EN',
  'ui.setTo': 'Interface language set to {lang}',

  'home.metaRailways': 'Indian Railways',
  'home.metaPassenger': 'Passenger information',
  'home.featuredService': 'Featured service',
  'home.distance': 'Distance',
  'home.journey': 'Journey',
  'home.halts': 'Halts',
  'home.runs': 'Runs',
  'home.openRunningStatus': 'Open running status',
  'home.openStationBoard': 'Open station board',
  'home.corridor': 'Corridor',
  'home.rake': 'Rake',
  'home.data': 'Data',
  'home.simulator': 'Built-in simulator',
  'home.workspacesLabel': 'Choose your workspace',
  'home.workspacesTitle': 'One railway journey. Two ways to get support.',
  'home.railSyncStrong': 'Plan and follow your journey',
  'home.railSyncCopy': 'Find trains, check running status, station boards, PNR and fares.',
  'home.railCareStrong': 'Find support along the way',
  'home.railCareCopy': 'Explore station health, accessibility and passenger assistance for your route.',
  'home.openRailSync': 'Open RailSync',
  'home.openRailCare': 'Open RailCare',
  'home.enterRailSync': 'Enter RailSync',
  'home.enterRailCare': 'Enter RailCare',
  'home.checkTrain': 'Check train 12952',
  'home.straightTo': 'Straight to',
  'home.activeTrains': 'Active trains',
  'home.stations': 'Stations',
  'home.zones': 'Zones',
  'home.punctuality': 'Punctuality',
  'home.footerDemo': 'RailSync · Demonstration project',
  'home.footerVerify': 'Verify journey details with the official source',

  'site.taglineRailSync': 'Railway information and journey tools',
  'site.taglineRailCare': 'Journey-aware passenger support',
  'site.demoNote': 'Demonstration project · verify journey details with the official source',

  'rc.tab.journey': 'Journey',
  'rc.tab.stations': 'Stations',
  'rc.tab.health': 'Travel health',
  'rc.tab.reports': 'Reports',
  'rc.tab.preferences': 'Preferences',
};

const HI = {
  'nav.overview': 'अवलोकन',
  'nav.brandHome': 'मुख्य पृष्ठ',
  'nav.welcome': 'स्वागत',
  'nav.findTrains': 'गाड़ियाँ खोजें',
  'nav.live': 'चलने की स्थिति',
  'nav.stationBoard': 'स्टेशन बोर्ड',
  'nav.pnr': 'पीएनआर स्थिति',
  'nav.fares': 'किराया',
  'nav.railcare': 'RailCare',
  'nav.operations': 'संचालन',
  'nav.admin': 'प्रशासन',
  'nav.review': 'समीक्षा',
  'nav.careAdmin': 'देखभाल प्रशासन',
  'nav.signIn': 'साइन इन',
  'nav.account': 'खाता',

  'header.sampleData': 'नमूना डेटा',
  'header.providerKeySet': 'प्रदाता कुंजी सेट',
  'header.sample': 'नमूना',
  'header.keySet': 'कुंजी सेट',
  'header.savedItems': 'सहेजे गए',
  'header.cart': 'यात्रा कार्ट',
  'header.help': 'सहायता',
  'header.muteAnnouncements': 'रेलवे घोषणाएँ बंद करें',
  'header.enableAnnouncements': 'रेलवे घोषणाएँ चालू करें',
  'header.muteShort': 'घोषणाएँ बंद करें',
  'header.enableShort': 'घोषणाएँ चालू करें',
  'header.announcements': 'घोषणाएँ',

  'ui.switchToHindi': 'इंटरफ़ेस हिंदी में बदलें',
  'ui.switchToEnglish': 'इंटरफ़ेस अंग्रेज़ी में बदलें',
  'ui.hindiShort': 'हिं',
  'ui.englishShort': 'EN',
  'ui.setTo': 'इंटरफ़ेस की भाषा अब {lang} है',

  'home.metaRailways': 'भारतीय रेल',
  'home.metaPassenger': 'यात्री जानकारी',
  'home.featuredService': 'चुनिंदा सेवा',
  'home.distance': 'दूरी',
  'home.journey': 'यात्रा समय',
  'home.halts': 'ठहराव',
  'home.runs': 'चलती है',
  'home.openRunningStatus': 'रनिंग स्टेटस खोलें',
  'home.openStationBoard': 'स्टेशन बोर्ड खोलें',
  'home.corridor': 'कॉरिडोर',
  'home.rake': 'रेक',
  'home.data': 'डेटा',
  'home.simulator': 'अंतर्निहित सिम्युलेटर',
  'home.workspacesLabel': 'अपना कार्यक्षेत्र चुनें',
  'home.workspacesTitle': 'एक रेल यात्रा। सहायता के दो तरीके।',
  'home.railSyncStrong': 'अपनी यात्रा की योजना बनाएँ और उसका पालन करें',
  'home.railSyncCopy': 'गाड़ियाँ खोजें, चलने की स्थिति, स्टेशन बोर्ड, पीएनआर और किराया देखें।',
  'home.railCareStrong': 'रास्ते भर सहायता पाएँ',
  'home.railCareCopy': 'अपने मार्ग के लिए स्टेशन स्वास्थ्य, सुगम्यता और यात्री सहायता देखें।',
  'home.openRailSync': 'RailSync खोलें',
  'home.openRailCare': 'RailCare खोलें',
  'home.enterRailSync': 'RailSync में जाएँ',
  'home.enterRailCare': 'RailCare में जाएँ',
  'home.checkTrain': 'गाड़ी 12952 देखें',
  'home.straightTo': 'सीधे जाएँ',
  'home.activeTrains': 'सक्रिय गाड़ियाँ',
  'home.stations': 'स्टेशन',
  'home.zones': 'ज़ोन',
  'home.punctuality': 'समयपालन',
  'home.footerDemo': 'RailSync · प्रदर्शन परियोजना',
  'home.footerVerify': 'यात्रा विवरण आधिकारिक स्रोत से जाँचें',

  'site.taglineRailSync': 'रेलवे जानकारी और यात्रा उपकरण',
  'site.taglineRailCare': 'यात्रा-आधारित यात्री सहायता',
  'site.demoNote': 'प्रदर्शन परियोजना · यात्रा विवरण आधिकारिक स्रोत से जाँचें',

  'rc.tab.journey': 'यात्रा',
  'rc.tab.stations': 'स्टेशन',
  'rc.tab.health': 'यात्रा स्वास्थ्य',
  'rc.tab.reports': 'रिपोर्ट',
  'rc.tab.preferences': 'प्राथमिकताएँ',
};

const DICTIONARIES = { en: EN, hi: HI };

export function isUiLanguage(value) {
  return UI_LANGUAGES.includes(value);
}

export function translate(lang, key, vars) {
  const table = DICTIONARIES[lang] || EN;
  let text = table[key] ?? EN[key] ?? key;
  if (vars) {
    for (const [name, value] of Object.entries(vars)) {
      text = text.replaceAll(`{${name}}`, String(value));
    }
  }
  return text;
}
