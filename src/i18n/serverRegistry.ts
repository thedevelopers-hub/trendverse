import { EN_DICTIONARY } from './dictionaries/en.js';
import { HI_DICTIONARY } from './dictionaries/hi.js';
import { MR_DICTIONARY } from './dictionaries/mr.js';
import { LANGUAGE_META, LanguageCode, SUPPORTED_LANGUAGES, UiDictionary } from './types.js';

export const SERVER_DICTIONARIES: Record<LanguageCode, UiDictionary> = {
  en: EN_DICTIONARY,
  hi: HI_DICTIONARY,
  mr: MR_DICTIONARY,
};

export function getServerDictionary(lang: LanguageCode): UiDictionary {
  return SERVER_DICTIONARIES[lang] ?? EN_DICTIONARY;
}

export { LANGUAGE_META, SUPPORTED_LANGUAGES };
export type { LanguageCode, UiDictionary };
