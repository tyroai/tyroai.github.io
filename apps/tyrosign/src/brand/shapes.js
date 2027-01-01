// Sekiz işaretin geometrisi: hepsi aynı küreden (merkez 32,32 · yarıçap 28) ve aynı 4 birimlik kesikten çıkar.
// Ürün şirketininki seçili veri setine göre değişir (MAKER).
// turns: aynı parçanın dönüşleri · guide: yapım çizgileri (Marka merceği)
import { datasetId } from "@tyro/world/datasets.js"

export const R = 28, GAP = 4
const n = (v) => +v.toFixed(3)
export const disc = (x, y, r) => `M${n(x - r)} ${n(y)}a${n(r)} ${n(r)} 0 1 0 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-2 * r)} 0Z`
const hw = (y, r = R) => Math.sqrt(r * r - (y - 32) ** 2)
/** Kürenin y1..y2 dilimi; at verilirse o eksenin solunda ya da sağında kalan parça */
const slab = (y1, y2, at, left) => {
  const L = (y) => (left === false ? at : 32 - hw(y)), Q = (y) => (left === true ? at : 32 + hw(y))
  return `M${n(L(y1))} ${y1}L${n(Q(y1))} ${y1}${left === true ? `L${at} ${y2}` : `A28 28 0 0 1 ${n(Q(y2))} ${y2}`}L${n(L(y2))} ${y2}${left === false ? "" : `A28 28 0 0 1 ${n(L(y1))} ${y1}`}Z`
}
const polar = (a, r, cx = 32, cy = 32) => [cx + r * Math.sin((a * Math.PI) / 180), cy - r * Math.cos((a * Math.PI) / 180)]
// Üçlü döngü: her kanat bir büyük yay ve iki yarım daireden; merkezden 2,2 birim açılınca aralık küreyle aynı
const blade = () => { const [x0, y0] = polar(0, R), [x1, y1] = polar(120, R); return `M32 32A14 14 0 0 1 ${n(x0)} ${n(y0)}A28 28 0 0 1 ${n(x1)} ${n(y1)}A14 14 0 0 0 32 32Z` }

/** Kürenin üst yayı s1'den s2'ye kayarken arada kalan kat */
const layer = (s1, s2) => { const X = (s) => Math.sqrt(R * R - (s * s) / 4), Y = (s) => n(32 + s / 2), L = (s) => n(32 - X(s)), Q = (s) => n(32 + X(s)); return s2 >= 2 * R ? `M${L(s1)} ${Y(s1)}A28 28 0 0 1 ${Q(s1)} ${Y(s1)}A28 28 0 0 1 ${L(s1)} ${Y(s1)}Z` : `M${L(s1)} ${Y(s1)}A28 28 0 0 1 ${Q(s1)} ${Y(s1)}A28 28 0 0 1 ${Q(s2)} ${Y(s2)}A28 28 0 0 0 ${L(s2)} ${Y(s2)}A28 28 0 0 1 ${L(s1)} ${Y(s1)}Z` }
/** Halkanın yedide biri, kenarları paralel kesikli */
const ray = (a, r0 = 16.6, r1 = R, g = 2) => { const w = (r) => (Math.asin(g / r) * 180) / Math.PI, h = 180 / 7, P = (x, r) => polar(x, r).map(n).join(" "); return `M${P(a - h + w(r1), r1)}A${r1} ${r1} 0 0 1 ${P(a + h - w(r1), r1)}L${P(a + h - w(r0), r0)}A${r0} ${r0} 0 0 0 ${P(a - h + w(r0), r0)}Z` }

/** İki yaydan yaprak: (x1,y1) sapından (x2,y2) ucuna */
const leaf = (x1, y1, x2, y2, r) => `M${x1} ${y1}A${r} ${r} 0 0 1 ${x2} ${y2}A${r} ${r} 0 0 1 ${x1} ${y1}Z`
/** Ürün şirketinin işareti seçili sektöre uyar: hepsi yine aynı küreden */
const MAKER = {
  "beyaz-esya": { name: "Kapak", d: [disc(32, 32, R) + disc(32, 32, 20.5) + disc(32, 32, 16.5) + disc(37.4, 26.6, 5)], guide: [[32, 32, R], [32, 32, 20.5], [32, 32, 16.5], [37.4, 26.6, 5]] },
  teknoloji: { name: "Ekran", d: [`${disc(32, 32, R)}M20 20H44A3 3 0 0 1 47 23V38A3 3 0 0 1 44 41H20A3 3 0 0 1 17 38V23A3 3 0 0 1 20 20Z`, "M22.6 25.6H32.6V30.2H22.6Z", `M25 45H39V48.6H25Z`], guide: [[32, 32, R]] },
  tarim: { name: "Filiz", d: [leaf(33.5, 59.5, 54.5, 12.5, 31), leaf(28.6, 59.5, 7.6, 27.5, 23.5)], guide: [[32, 32, R]] },
  otomotiv: { name: "Teker", d: [disc(32, 32, R) + disc(32, 32, 20.5) + disc(32, 32, 16.5) + Array.from({ length: 5 }, (_, k) => disc(...polar(k * 72, 10.2), 3.5)).join("")], guide: [[32, 32, R], [32, 32, 20.5], [32, 32, 16.5], [32, 32, 10.2]] },
  "gida-icecek": { name: "Başak", d: [leaf(32, 25.5, 32, 3.5, 12.4), leaf(30.4, 42, 11.4, 21, 17), leaf(52.6, 21, 33.6, 42, 17), leaf(30.4, 61, 11.4, 40, 17), leaf(52.6, 40, 33.6, 61, 17)], guide: [[32, 32, R]] },
  saglik: { name: "Artı", d: [`${disc(32, 32, R)}M27.6 17H36.4V27.6H47V36.4H36.4V47H27.6V36.4H17V27.6H27.6Z`], guide: [[32, 32, R]] },
}[datasetId()]

export const SHAPES = {
  // Işık: kürenin içindeki göz, gelen ışığa bakar
  TYTC: { name: "Işık", d: [disc(32, 32, R) + disc(26.3, 26.3, 16.6) + disc(23.4, 23.4, 8.6)], guide: [[32, 32, R], [26.3, 26.3, 16.6], [23.4, 23.4, 8.6]] },
  // Damla: kürenin üstünden akan boya; uzun damla dibe varmak üzere
  TYBO: MAKER ?? { name: "Damla", d: [`M${n(32 - hw(27))} 27A28 28 0 0 1 ${n(32 + hw(27))} 27H52A4.6 4.6 0 0 0 47.4 31.6V42A7.2 7.2 0 0 1 33 42V31.6A4.6 4.6 0 0 0 28.4 27H27.6A4.6 4.6 0 0 0 23 31.6V32A5.6 5.6 0 0 1 11.8 32V27Z`, `M4 32H7.8A9.6 9.6 0 0 0 27 32V31.6A1 1 0 0 1 29 31.6V42A11.2 11.2 0 0 0 51.4 42V31.6A.6 .6 0 0 1 52 31H60A28 28 0 0 1 4 32Z`], guide: [[32, 32, R], [40.2, 42, 7.2], [40.2, 42, 11.2], [17.4, 32, 5.6]] },
  // Örgü: şaşırtmalı derz, toplam yedi tuğla
  TYYK: { name: "Örgü", d: [slab(4, 20, 30, true), slab(4, 20, 34, false), slab(24, 40, 14, true), "M18 24H46V40H18Z", slab(24, 40, 50, false), slab(44, 60, 30, true), slab(44, 60, 34, false)], guide: [[32, 32, R]] },
  // Katman: aynı küre aşağı kaydıkça kat kat örter
  TYIZ: { name: "Katman", d: [layer(0, 9.6), layer(13.6, 23.2), layer(27.2, 36.8), layer(40.8, 56)], guide: [[32, 32, R], [32, 45.6, R], [32, 59.2, R], [32, 72.8, R]] },
  // Yol: kürenin iki yarısı birbirinin üstünden kayar
  TYLJ: { name: "Yol", d: ["M12.2 30A25.4 25.4 0 0 1 63 30Z", "M1 34H51.8A25.4 25.4 0 0 1 1 34Z"], turn: -45, guide: [[37.6, 30, 25.4], [26.4, 34, 25.4]] },
  // Tekne: gövde kürenin dibi, yelken kürenin yayı
  TYDZ: { name: "Tekne", d: [`M${n(32 - hw(43))} 43H${n(32 + hw(43))}A28 28 0 0 1 ${n(32 - hw(43))} 43Z`, `M36 39V4.3A28 28 0 0 1 ${n(32 + hw(39))} 39Z`, `M32 39V11A36 36 0 0 1 10 39Z`], guide: [[32, 32, R], [-4, 11, 36]] },
  // Pervane: üç kanat, tek döngü
  TYEN: { name: "Pervane", d: [blade()], turns: [0, 120, 240], push: 3.4, scale: 0.9, guide: [[32, 32, R], [32, 18, 14], [44.12, 39, 14], [19.88, 39, 14]] },
  // Yedi ışık: bir küre, çevresinde yedi ışık
  TYHL: { name: "Yedi ışık", d: [disc(32, 32, 12.6), ...Array.from({ length: 7 }, (_, k) => ray(k * (360 / 7)))], guide: [[32, 32, R], [32, 32, 16.6], [32, 32, 12.6]] },
  // 14. marka mühründen önce bütün şirketlerin ortak işareti (yalnız eski/yeni perdesinde görünür)
  ONCE: { name: "Küre", past: true, d: [disc(32, 32, 24)], guide: [[32, 32, 24]] },
}
