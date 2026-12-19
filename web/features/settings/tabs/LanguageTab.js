'use client';

// Settings → Language: the interface language.

import { useRef } from 'react';
import { useLanguage } from '@/features/language/LanguageProvider';
import { LANGUAGES } from '@/features/language/translate';
import { useCustomer } from '@/features/customer/CustomerProvider';

const FLAGS = { en: '🇬🇧', vi: '🇻🇳', zh: '🇨🇳', ko: '🇰🇷' };

export function LanguageTab() {
  const { locale, setLocale, t } = useLanguage();
  const { savePreference } = useCustomer();
  const options = useRef([]);

  function onKeyDown(event, index) {
    const last = LANGUAGES.length - 1;
    let next;
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') next = index === last ? 0 : index + 1;
    if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') next = index === 0 ? last : index - 1;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = last;
    if (next == null) return;
    event.preventDefault();
    options.current[next]?.focus();
  }

  return (
    <>
      <p>{t('Your choice is saved automatically.')}</p>
      <div role="radiogroup" aria-label={t('Interface language')} className="language-options">
        {LANGUAGES.map((language, index) => (
          <button
            key={language.code}
            ref={(node) => {
              options.current[index] = node;
            }}
            type="button"
            role="radio"
            aria-checked={locale === language.code}
            tabIndex={locale === language.code ? 0 : -1}
            className={`language-option ${locale === language.code ? 'is-selected' : ''}`}
            onClick={() => {
              setLocale(language.code);
              savePreference({ locale: language.code });
            }}
            onKeyDown={(event) => onKeyDown(event, index)}
          >
            <span className="language-symbol" aria-hidden="true">
              {FLAGS[language.code]}
            </span>
            <span className="language-name" lang={language.code}>
              {language.label}
            </span>
            {locale === language.code && (
              <span className="language-check" aria-hidden="true">
                ✓
              </span>
            )}
          </button>
        ))}
      </div>
    </>
  );
}
