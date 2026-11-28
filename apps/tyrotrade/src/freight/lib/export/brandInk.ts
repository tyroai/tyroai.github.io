/**
 * SUNUM ÇIKTISININ MÜREKKEBİ — marka renklerini AÇIK ZEMİNDE okunur hâle
 * getirir.
 *
 * ─── NEDEN GEREKLİ ───────────────────────────────────────────────────────
 *
 * Üretilen dosya AÇIK TEMALIDIR (bir rapor kâğıda basılır ve beyaz zeminde
 * okunur), ama renkleri o an ekranda ne varsa oradan alıyoruz. Uygulamanın
 * bazı paletleri bu varsayımı kırıyor: `.dark[data-palette="black"]`
 * `--brand-deep` / `--brand-via` / `--brand-text` ve beş `--brand-logo-*`
 * token'ının HEPSİNİ `#ffffff` yapıyor (`src/index.css`). O paletteyken
 * çıktı alan kullanıcı beyaz zemine beyaz metin basardı — hata vermeden.
 *
 * İki savunma:
 *   1. `guardBrand` — dejenere bir rampayı (neredeyse beyaz) TOPTAN açık
 *      tema varsayılanıyla değiştirir. Yarım değiştirmek, logonun yarısı
 *      bir palet yarısı başka palet demek olurdu.
 *   2. `inkify` — METİN olarak kullanılan tonları, hue'yu koruyarak
 *      siyaha doğru karartıp beyaz üstünde WCAG AA (4.5:1) eşiğine
 *      çıkarır. Dolgu olarak kullanılan tonlara (gradyan durağı)
 *      uygulanmaz: orada kontrast şartı yok.
 *
 * DOM'a HİÇ dokunmaz — saf fonksiyonlar, izole olarak sınanabilir.
 */

export type Rgb = [number, number, number];

export function parseRgb(s: string): Rgb | null {
  const m = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i.exec(s);
  if (m) return [Number(m[1]), Number(m[2]), Number(m[3])];
  const h = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(s.trim());
  if (!h) return null;
  const v =
    h[1].length === 3
      ? h[1]
          .split("")
          .map((c) => c + c)
          .join("")
      : h[1];
  return [parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16)];
}

const lin = (c: number) => {
  const x = c / 255;
  return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
};

export const relLum = (rgb: Rgb): number =>
  0.2126 * lin(rgb[0]) + 0.7152 * lin(rgb[1]) + 0.0722 * lin(rgb[2]);

/** Beyaz zemine karşı kontrast oranı. */
export const contrastOnWhite = (rgb: Rgb): number => 1.05 / (relLum(rgb) + 0.05);

const hex = (n: number) =>
  Math.round(Math.max(0, Math.min(255, n)))
    .toString(16)
    .padStart(2, "0");

/** Hue'yu koruyarak siyaha doğru karartır; beyaz üstünde hedef kontrasta çıkar. */
export function inkify(color: string, target = 4.5): string {
  const p = parseRgb(color);
  if (!p) return color;
  let f = 1;
  while (f > 0.05 && contrastOnWhite([p[0] * f, p[1] * f, p[2] * f]) < target) f -= 0.01;
  return `#${hex(p[0] * f)}${hex(p[1] * f)}${hex(p[2] * f)}`;
}

/** Açık tema varsayılanı — uygulamanın kendi Ocean Breeze ailesinden. */
export const LIGHT_FALLBACK = {
  deep: "#03045e",
  via: "#0077b6",
  text: "#0077b6",
  logo: ["#48cae4", "#00b4d8", "#0077b6", "#00b4d8", "#03045e"] as [
    string,
    string,
    string,
    string,
    string,
  ],
};

export interface GuardedBrand {
  /** Bölüm numaraları, bölüm adı, içindekiler — METİN, mürekkeplendirilmiş. */
  brand: string;
  /** Yalnız gradyanın ikinci durağı — dolgu, asla metin. */
  brand2: string;
  /** Kelime markasındaki "Trade" — METİN, mürekkeplendirilmiş. */
  brandInk: string;
  /** Gradyanın ilk durağı. */
  band1: string;
  logo: [string, string, string, string, string];
  /** Rampa dejenereydi ve varsayılanla değiştirildi. */
  degenerate: boolean;
}

/**
 * ⚠️ `inkify`DEN ÖNCE ÇALIŞIR. `inkify("#ffffff")` ölü bir griye çözülür;
 * dejenere bir rampa TOPTAN değiştirilmek zorunda.
 */
export function guardBrand(b: {
  deep: string;
  via: string;
  text: string;
  logo: string[];
}): GuardedBrand {
  const lum = (s: string) => {
    const p = parseRgb(s);
    return p ? relLum(p) : 0.5;
  };
  const logoMean = b.logo.reduce((a, c) => a + lum(c), 0) / (b.logo.length || 1);
  const degenerate = lum(b.deep) > 0.85 || lum(b.via) > 0.85 || logoMean > 0.85;
  const src = degenerate ? LIGHT_FALLBACK : b;
  return {
    brand: inkify(src.deep),
    brand2: src.via,
    brandInk: inkify(src.text),
    band1: src.deep,
    logo: (src.logo as string[]).slice(0, 5) as [string, string, string, string, string],
    degenerate,
  };
}
