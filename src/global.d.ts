import type messages from '../messages/sw.json';
import type { Locale } from './i18n/locales';

// Typed message keys and locales for next-intl (sw.json is the reference; en.json must match).
declare module 'next-intl' {
  interface AppConfig {
    Locale: Locale;
    Messages: typeof messages;
  }
}
