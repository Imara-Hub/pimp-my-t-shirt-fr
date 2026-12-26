import { isLocale } from '@/i18n/locales';

export interface Localized {
  sw: string;
  en: string;
}

/**
 * Customer-facing API text is `{ sw, en }`: the text in `locale`, else the other language (a
 * field left empty in one language still shows something). Server and client.
 */
export function pickText(text: Localized | null | undefined, locale: string): string {
  if (!text) return '';
  return text[isLocale(locale) ? locale : 'sw'] || text.sw || text.en;
}
