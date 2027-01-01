export type Locale = "tr" | "en" | "ru" | "ar"

export interface LocaleContextValue {
  locale: Locale
  setLocale: (next: Locale) => void
  toggle: () => void
  t: {
    (key: string): string
    (key: string, fallback: string): string
    (key: string, vars: Record<string, string | number>): string
    (key: string, fallback: string, vars: Record<string, string | number>): string
  }
}

export function useLocale(): LocaleContextValue
