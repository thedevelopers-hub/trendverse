import React, { createContext, useContext } from 'react';
import { EN_DICTIONARY } from './dictionaries/en';
import { LANGUAGE_META, LanguageCode, LanguageMetadata, SUPPORTED_LANGUAGES, UiDictionary } from './types';

export type { LanguageCode, LanguageMetadata, UiDictionary };
export { LANGUAGE_META, SUPPORTED_LANGUAGES };

const dictionaryCache: Partial<Record<LanguageCode, UiDictionary>> = {
  en: EN_DICTIONARY,
};

export async function ensureDictionaryLoaded(lang: LanguageCode): Promise<UiDictionary> {
  if (dictionaryCache[lang]) {
    return dictionaryCache[lang]!;
  }
  if (lang === 'hi') {
    const mod = await import('./dictionaries/hi');
    dictionaryCache.hi = mod.HI_DICTIONARY;
    return mod.HI_DICTIONARY;
  }
  if (lang === 'mr') {
    const mod = await import('./dictionaries/mr');
    dictionaryCache.mr = mod.MR_DICTIONARY;
    return mod.MR_DICTIONARY;
  }
  return EN_DICTIONARY;
}

export function getLoadedDictionary(lang: LanguageCode): UiDictionary {
  return dictionaryCache[lang] ?? EN_DICTIONARY;
}

export interface I18nContextValue {
  lang: LanguageCode;
  meta: LanguageMetadata;
  t: UiDictionary;
  onSwitchLanguage: (nextLang: LanguageCode) => void;
}

const I18nContext = createContext<I18nContextValue>({
  lang: 'en',
  meta: LANGUAGE_META.en,
  t: EN_DICTIONARY,
  onSwitchLanguage: () => {},
});

export const I18nProvider: React.FC<{
  lang: LanguageCode;
  onSwitchLanguage: (nextLang: LanguageCode) => void;
  children: React.ReactNode;
}> = ({ lang, onSwitchLanguage, children }) => {
  const value: I18nContextValue = {
    lang,
    meta: LANGUAGE_META[lang],
    t: getLoadedDictionary(lang),
    onSwitchLanguage,
  };
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}

export function pickLang<T = string>(lang: LanguageCode, en: T, hi: T, mr: T): T {
  if (lang === 'hi') return hi;
  if (lang === 'mr') return mr;
  return en;
}
