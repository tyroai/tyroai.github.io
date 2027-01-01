import { resolveBrandVar } from "@/freight/hooks/useBrandAccent";
import { LIGHT_FALLBACK } from "@/freight/lib/export/brandInk";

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
