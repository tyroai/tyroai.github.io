// Portre: fotoğrafı olmayan kişiye addan üretilen geometrik portre. Aynı ad hep aynı portre.
// Baş küre kesitidir: sol yanı ışıkta, sağ yanı gölgede; saç, yaka ve gözlük addan gelir.
import { rng } from "../../tyro-ui/src/lib/rng.js"

const fold = (s) => s.toLocaleLowerCase("tr").replace(/ç/g, "c").replace(/ğ/g, "g").replace(/ı/g, "i").replace(/ö/g, "o").replace(/ş/g, "s").replace(/ü/g, "u").replace(/â/g, "a")
// İki rengi gözün gördüğü uzayda (OKLab) karıştır
const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }
const gam = (v) => Math.round(255 * Math.min(1, Math.max(0, v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)))
const lab = (h) => {
  const [r, g, b] = [1, 3, 5].map((i) => lin(parseInt(h.slice(i, i + 2), 16)))
  const l = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0514 * b), m = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b), s = Math.cbrt(0.0883 * r + 0.2817 * g + 0.63 * b)
  return [0.2105 * l + 0.7936 * m - 0.0041 * s, 1.978 * l - 2.4286 * m + 0.4506 * s, 0.0259 * l + 0.7828 * m - 0.8087 * s]
}
const ok = (a, b, t) => {
  const x = lab(a), y = lab(b), [L, A, B] = x.map((v, i) => v + (y[i] - v) * t)
  const l = (L + 0.3963 * A + 0.2158 * B) ** 3, m = (L - 0.1056 * A - 0.0639 * B) ** 3, s = (L - 0.0895 * A - 1.2915 * B) ** 3
  return `#${[4.0767 * l - 3.3077 * m + 0.231 * s, -1.2685 * l + 2.6098 * m - 0.3413 * s, -0.0042 * l - 0.7034 * m + 1.7076 * s].map((v) => gam(v).toString(16).padStart(2, "0")).join("")}`
}
// Kurum paleti verilmezse kişinin giysisi bu takımlardan biri
const TONES = [
  ["#f6efe4", "#f0cdb6", "#7f9c8c", "#d13a1c", "#231512"], ["#edf5f3", "#b4e2dc", "#0f9c97", "#1f3fd1", "#0b1236"], ["#fdf4db", "#ffd66e", "#7b4a9c", "#e07f00", "#2a1433"],
  ["#f3f3e2", "#d3dba0", "#cf7f63", "#61701a", "#1d210c"], ["#ebf1f1", "#bed3d6", "#c2759b", "#0b6373", "#09212a"], ["#f6eee5", "#e8c4a1", "#7fa8c9", "#84381a", "#27120a"],
].map(([ground, tint, second, accent, ink]) => ({ ground, tint, second, accent, ink }))
const toneOf = (name) => rng(`giysi:${name}`).pick(TONES)

// Saçı adla uyuşsun diye kaba bir sözlük; bilinmeyen adda her iki kümeye de açık kesimler
const LONG = new Set("selin zeynep derya gizem ayse elif melis seda pelin cansu neslihan ebru defne buse nazli ipek ece lara begum sinem asli figen nehir tulin pinar selma gulce ilgin ruya hande esra naz sila yasemin elvan nil irem burcu meltem".split(" "))
const SHORT = new Set("omer haluk kaan onur can mert emre tuna ferit baris levent berk umut volkan oguz yigit alper tolga cem gokhan arda kerem sarp koray hakan riza okan tarik kaya poyraz doruk mete tamer eren serdar".split(" "))
const HAIR = {
  // arka: başın gerisinde, ön: alnın üstünde
  kirpik: { on: "M31.5 41C30 24 40 17.5 51 17.5S71 25 68.5 41C66.5 35 64 31.5 60 30C52 33 40 33 36.5 31.5C34 34 32.5 37 31.5 41Z" },
  yana: { on: "M31 43C28 26 37 16 52 16.5C66 17 72 28 69 42C67 35 63 31 57.5 28.5C52 34 41 36.5 34.5 35.5C32.5 37.5 31.5 40 31 43Z" },
  dalgali: { on: "M31 42C27 38 28 31 32 29C31 23 37 19 41 20.5C44 15 52 14.5 55 18.5C60 15.5 67 19 66.5 24.5C71 26.5 72 34 69 42C67.5 36 65 33.5 61.5 32.5C58 35 54 34.5 51.5 32.5C47 35.5 42 35 39.5 32.5C35 34 32.5 37 31 42Z" },
  kisa: { on: "M32 39C32 25 40 19.5 50 19.5S68 25 68 39C66 31.5 60 28 50 28S34 31.5 32 39Z" },
  kut: { arka: "M27 62C24 40 28 15.5 50 15.5S76 40 73 62C67 66 60 64 60 60H40C40 64 33 66 27 62Z", on: "M32 42C32 27 40 21 50 21S68 27 68 42C66 34 61 31 55 30C48 35 38 35 34.5 34.5C33 37 32.4 39 32 42Z" },
  uzun: { arka: "M28 84C22 60 24 15 50 15S78 60 72 84C64 88 60 80 60 70H40C40 80 36 88 28 84Z", on: "M31.6 44C30 27 40 20.5 50 20.5S70 27 68.4 44C66 37 60 31 50 24C42 33 34.5 37 31.6 44Z" },
  topuz: { arka: "M39 13.5A11 9.5 0 1 1 61 13.5A11 9.5 0 1 1 39 13.5Z", on: "M31.6 42C31 26 40 18.5 50 18.5S69 26 68.4 42C66 35 61 31.5 57 29.5C49 34.5 38 34.5 34.5 34C33 36.5 32 39 31.6 42Z" },
  orgu: { arka: "M66 40C76 44 78 56 74 66C79 72 77 84 70 90C66 84 66 76 69 70C63 64 62 48 66 40Z", on: "M31.6 43C30 26 40 18 51 18S72 27 68.8 44C67 36 63 31 56 28C50 34 38 36 34.5 35.5C33 38 32 40 31.6 43Z" },
}
const WOMEN = ["kut", "uzun", "topuz", "orgu", "dalgali"], MEN = ["kirpik", "yana", "kisa", "dalgali"], ANY = ["dalgali", "yana", "kut", "kirpik"]
/** Yaka: üst giysi rengi, içlik rengi, çizgi rengi */
const COLLAR = [
  (a, b, l) => `<path d="M40 66L50 82L60 66L56 62H44Z" fill="${b}"/><path d="M43.5 65L31 74L48 100H50V83Z" fill="${l}"/><path d="M56.5 65L69 74L52 100H50V83Z" fill="${l}" opacity=".72"/>`,
  (a, b, l) => `<path d="M39 66C42 76 58 76 61 66L57 63H43Z" fill="${l}"/>`,
  (a, b, l) => `<path d="M38.5 60H61.5V71C56 75 44 75 38.5 71Z" fill="${a}"/><path d="M50 60H61.5V71C58.5 73 54 74 50 74Z" fill="${l}" opacity=".5"/>`,
  (a, b, l) => `<path d="M41 65L50 79L59 65L56 62H44Z" fill="${b}"/><path d="M41 64L35.5 70L45.5 79.5L50 77.5Z" fill="${b}"/><path d="M59 64L64.5 70L54.5 79.5L50 77.5Z" fill="${b}" opacity=".78"/>`,
]

/** Kare SVG metni. seed: aynı tohum aynı yüz · q: giysinin tonları · p: zeminin tonları (koyu zeminde farklı) */
export function drawPortrait({ name, seed = name, q = toneOf(name), p = q }, size = 160) {
  const r = rng(`portre:${seed}`), first = fold(String(name ?? "")).split(" ")[0]
  const style = HAIR[r.pick(LONG.has(first) ? WOMEN : SHORT.has(first) ? MEN : ANY)], hair = r.pick([q.ink, ok(q.accent, q.ink, 0.55), ok(q.second, q.ink, 0.5), q.ink]), wear = r.pick([q.accent, q.second, q.ink, ok(q.accent, q.ink, 0.35)])
  const skin = ok(ok("#f3cdb1", "#9a5f3f", r() ** 1.6), q.tint, 0.16), shade = ok(skin, q.accent, 0.34), line = ok(wear, wear === q.ink ? "#ffffff" : q.ink, 0.24), under = wear === q.ink ? q.ground : r.pick([q.ground, q.tint]), sun = wear === q.second ? q.accent : q.second, sx = r.between(26, 74), sy = r.between(26, 42), sr = r.between(25, 33), glass = r.chance(0.24)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100"><defs><linearGradient id="z" x2=".7" y2="1"><stop offset="0" stop-color="${p.tint}"/><stop offset="1" stop-color="${ok(p.tint, p.accent, 0.26)}"/></linearGradient><linearGradient id="s" x2="1" y2="1"><stop offset="0" stop-color="${ok(sun, "#ffffff", 0.32)}"/><stop offset="1" stop-color="${sun}"/></linearGradient><linearGradient id="w" x2="1" y2=".6"><stop offset="0" stop-color="${ok(wear, "#ffffff", 0.2)}"/><stop offset=".55" stop-color="${wear}"/><stop offset="1" stop-color="${ok(wear, q.ink, 0.42)}"/></linearGradient><linearGradient id="h" x2="1" y2=".7"><stop offset="0" stop-color="${ok(hair, "#ffffff", 0.24)}"/><stop offset=".6" stop-color="${hair}"/></linearGradient></defs><rect width="100" height="100" fill="url(#z)"/><circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="${sr.toFixed(1)}" fill="url(#s)"/>${style.arka ? `<path d="${style.arka}" fill="${ok(hair, "#000000", 0.18)}"/>` : ""}<path d="M8 104C8 82 20 72 38 69L50 66L62 69C80 72 92 82 92 104Z" fill="url(#w)"/><path d="M42 52H58V67C58 71 54.5 74 50 74S42 71 42 67Z" fill="${shade}"/>${COLLAR[r.int(0, 3)](wear, under, line)}<path d="M50 21C61 21 68 29 68 41S60 63.5 50 63.5S32 53 32 41S39 21 50 21Z" fill="${skin}"/><path d="M50 21C61 21 68 29 68 41S60 63.5 50 63.5C54 57 52.5 50 53.5 45C54.5 38 51 30 50 21Z" fill="${shade}" opacity=".78"/><path d="${style.on}" fill="url(#h)"/>${glass ? `<g fill="none" stroke="${q.ink}" stroke-width="1.5"><circle cx="41.6" cy="43.5" r="5.6"/><circle cx="58.4" cy="43.5" r="5.6"/><path d="M47.2 43Q50 41.4 52.8 43"/></g>` : ""}</svg>`
}
