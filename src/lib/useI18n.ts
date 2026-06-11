import { useApp } from '../context/AppContext';
import { translations, Locale } from './i18n';

/** Replace {key} placeholders in a string */
function interpolate(str: string, vars?: Record<string, string | number>): string {
  if (!vars) return str;
  return str.replace(/\{(\w+)\}/g, (_, key) => String(vars[key] ?? `{${key}}`));
}

export function useI18n() {
  try {
    const { locale } = useApp();
    const t = translations[locale as Locale] ?? translations.en;

    /** Translate a dot-path key with optional interpolation vars */
    function tr(path: string, vars?: Record<string, string | number>): string {
      try {
        const parts = path.split('.');
        let node: any = t;
        for (const p of parts) {
          node = node?.[p];
          if (node === undefined) {
            // Fallback to English
            let fallback: any = translations.en;
            for (const fp of parts) fallback = fallback?.[fp];
            return interpolate(typeof fallback === 'string' ? fallback : path, vars);
          }
        }
        return interpolate(typeof node === 'string' ? node : path, vars);
      } catch (error) {
        console.error('Translation error for key:', path, error);
        return path; // Return the key itself as fallback
      }
    }

    return { t, tr, locale: locale as Locale };
  } catch (error) {
    console.error('useI18n hook error:', error);
    // Return safe fallback
    return { 
      t: translations.en, 
      tr: (path: string) => path, 
      locale: 'en' as Locale 
    };
  }
}
