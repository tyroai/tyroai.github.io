// Logo renkleri — bileşen dosyasından ayrı (sabit ihraç etmek fast refresh'i bozar).

export type LogoColors = {
  /** Sol parça, üst kol ve "forecast" */
  tone: string
  /** Gövde */
  deep: string
  /** Gövdeyle kol arasındaki kıvrım */
  curve: string
  tyro: string
  forecast: string
}

/** Ayarlar → Tema. Varsayılan turuncu (uygulamanın vurgu rengi), yeşil kurumsal logonun kendisi. */
export type LogoThemeId = 'orange' | 'green'

export const DEFAULT_LOGO_THEME: LogoThemeId = 'orange'

export const LOGO_THEMES: Record<LogoThemeId, LogoColors> = {
  // Uygulamanın turuncusu (#f07a23 → #b85216, giriş düğmesi ve vurgular); kıvrım ve
  // "tyro" kurumsal logodaki lacivertler.
  orange: { tone: '#f07a23', deep: '#b85216', curve: '#233566', tyro: '#1e467a', forecast: '#f07a23' },
  // Kurumsal logo (tyroforecastlogo.jpg'den ölçüldü).
  green: { tone: '#74ab2c', deep: '#56762b', curve: '#233566', tyro: '#1e467a', forecast: '#74ab2c' },
}

/** Temanın logo renkleri; koyu zeminde (giriş ekranı) "tyro" beyaz. */
export function logoColorsFor(theme: LogoThemeId, onDark = false): LogoColors {
  const c = LOGO_THEMES[theme] ?? LOGO_THEMES[DEFAULT_LOGO_THEME]
  return onDark ? { ...c, tyro: '#ffffff' } : c
}
