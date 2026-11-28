import { resolveBrandVar } from "@/freight/hooks/useBrandAccent";
import { LIGHT_FALLBACK } from "@/freight/lib/export/brandInk";

/**
 * Sunum çıktılarının MARKA RENKLERİ — açık temada çözülmüş hâliyle.
 *
 * Çıktı AÇIK TEMALIDIR (kâğıda basılıyor) ama renkler o an ekranda ne varsa
 * oradan okunuyor. Koyu temada `.dark` bir an için kaldırılıp token'lar açık
 * tema değerleriyle çözülür ve hemen geri konur — senkron, arada boyama yok.
 * Tek yan etkisi `useBrandAccent`in `MutationObserver`ını iki kez
 * tetiklemek; o da sınıf geri konduktan sonra doğru değere çözüyor.
 *
 * ⚠️ DOM'a dokunur, o yüzden `brandInk.ts`te DEĞİL burada (o dosya saf).
 * İki sunum da (Sabit Giderler · E.M Bakış P&L) BURADAN okur — ikinci bir
 * kopya, iki raporun aynı palette iki ayrı marka rengi basması demekti.
 */
export function withLightTheme<T>(fn: () => T): T {
  const root = document.documentElement;
  const wasDark = root.classList.contains("dark");
  if (wasDark) root.classList.remove("dark");
  try {
    return fn();
  } finally {
    if (wasDark) root.classList.add("dark");
  }
}

/** `guardBrand`e verilecek ham marka rampası. */
export function readLightBrand() {
  return withLightTheme(() => ({
    deep: resolveBrandVar("--brand-deep", LIGHT_FALLBACK.deep),
    via: resolveBrandVar("--brand-via", LIGHT_FALLBACK.via),
    text: resolveBrandVar("--brand-text", LIGHT_FALLBACK.text),
    logo: [1, 2, 3, 4, 5].map((i) =>
      resolveBrandVar(`--brand-logo-${i}`, LIGHT_FALLBACK.logo[i - 1]),
    ),
  }));
}
