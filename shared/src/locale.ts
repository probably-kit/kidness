export const locales = ['fi', 'en', 'ru'] as const;
export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = 'fi';

export function isLocale(value: unknown): value is Locale {
  return locales.some((locale) => locale === value);
}
