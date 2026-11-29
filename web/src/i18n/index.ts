/**
 * The website in five languages (2026-11-29, the user: the app speaks five,
 * so the site does too). English lives at the root, the others under
 * `/de/`, `/fr/`, `/es/`, `/it/`.
 *
 * Only the core pages are translated: home, weddings, missions, pricing
 * (`TRANSLATED`). The guides, comparisons, blog, legal texts and the web
 * camera (`/j/`) are English for now — their keywords need research per
 * language, not a translation. The phone mockups (Phone.astro) still show
 * the app's English screens.
 *
 * `en.ts` is the source; the other four are typed against it, so a missing
 * string does not compile. Translated by Claude, read by no native speaker.
 * Informal address everywhere, as in the app.
 */
import { en, type Dict } from './en';
import { de } from './de';
import { fr } from './fr';
import { es } from './es';
import { it } from './it';

export const LANGS = ['en', 'de', 'fr', 'es', 'it'] as const;
export type Lang = (typeof LANGS)[number];
/** The languages with a prefix: one folder each under src/pages/. */
export const PREFIXED = ['de', 'fr', 'es', 'it'] as const;

export const LANG_NAMES: Record<Lang, string> = {
  en: 'English',
  de: 'Deutsch',
  fr: 'Français',
  es: 'Español',
  it: 'Italiano',
};
/** For `og:locale`. */
export const OG_LOCALES: Record<Lang, string> = { en: 'en_US', de: 'de_DE', fr: 'fr_FR', es: 'es_ES', it: 'it_IT' };
/** For number formatting. */
const LOCALES: Record<Lang, string> = { en: 'en-US', de: 'de-DE', fr: 'fr-FR', es: 'es-ES', it: 'it-IT' };

const DICTS: Record<Lang, Dict> = { en, de, fr, es, it };

/** The pages that exist in every language, as their English path. */
export const TRANSLATED = ['/', '/wedding/', '/missions/', '/pricing/'] as const;

/** The page's language, from its path. */
export function langOf(url: URL): Lang {
  const first = url.pathname.split('/')[1];
  return (PREFIXED as readonly string[]).includes(first) ? (first as Lang) : 'en';
}

export function dict(lang: Lang): Dict {
  return DICTS[lang];
}

/** The English path of a page (`/de/pricing/` → `/pricing/`). */
export function basePath(pathname: string): string {
  const lang = langOf(new URL(pathname, 'https://x'));
  return lang === 'en' ? pathname : pathname.slice(lang.length + 1) || '/';
}

/** Whether a page exists in every language. */
export function isTranslated(pathname: string): boolean {
  return (TRANSLATED as readonly string[]).includes(basePath(pathname));
}

/**
 * A link in `lang`: a translated page gets the prefix (anchors kept), anything
 * else (guides, blog, legal, the demo) stays as it is.
 */
export function localize(lang: Lang, href: string): string {
  if (lang === 'en' || !href.startsWith('/')) return href;
  const hash = href.indexOf('#');
  const path = hash === -1 ? href : href.slice(0, hash);
  const rest = hash === -1 ? '' : href.slice(hash);
  if (!(TRANSLATED as readonly string[]).includes(path)) return href;
  return `/${lang}${path}${rest}`;
}

/** `{name}` placeholders. */
export function fmt(text: string, vars: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (match, key: string) => (key in vars ? String(vars[key]) : match));
}

/** A US dollar price as the language writes it ("$14.99", "14,99 $"). */
export function usd(lang: Lang, amount: number): string {
  return new Intl.NumberFormat(LOCALES[lang], {
    style: 'currency',
    currency: 'USD',
    currencyDisplay: 'narrowSymbol',
  }).format(amount);
}

export type { Dict };
