'use client';

import { useApp } from '@/context/AppContext';

/**
 * Switches the interface between English and Hindi.
 * The label shows the language you switch to.
 */
export default function UiLanguageButton({ className = 'language-button', showFull = false }) {
  const { uiLanguage, toggleUiLanguage, t } = useApp();
  const nextIsHindi = uiLanguage !== 'hi';
  const label = nextIsHindi ? t('ui.hindiShort') : t('ui.englishShort');
  const title = nextIsHindi ? t('ui.switchToHindi') : t('ui.switchToEnglish');

  return (
    <button
      type="button"
      className={className}
      onClick={toggleUiLanguage}
      aria-label={title}
      title={title}
    >
      {showFull ? (nextIsHindi ? 'हिंदी' : 'English') : label}
    </button>
  );
}
