// Ürün adları ("forecast", "stock", "franchise"…) logonun "tyr" harfleriyle AYNI iskelette ama
// İNCE çizgiyle: "tyro" ana isim, ürün adı onun yanında sakin durur (aynı kalınlıkta ikisi yarışıyordu).
// Düzlem logo kitiyle aynı (`tyroWordmark.js`): x-yüksekliği 86→186, çıkıntı 40, iniş ~246. Harfler orta
// çizgi olarak tanımlı, `stroke` ile çizilir.
export const STROKE = 16
/** Küre ile ürün adı arası (kürenin kenarından ilk harfin dış kenarına). */
export const WORD_GAP = 50
const GAP = 40 // harf orta çizgileri arası boşluk

/** Harf: orta çizgi yolu (0'dan başlar) ve genişlik. */
const GLYPHS = {
  a: { d: "M0 136A50 50 0 1 1 100 136A50 50 0 1 1 0 136M100 86V186", w: 100 },
  c: { d: "M88.3 103.9A50 50 0 1 0 88.3 168.1", w: 88 },
  d: { d: "M0 136A50 50 0 1 1 100 136A50 50 0 1 1 0 136M100 40V186", w: 100 },
  e: { d: "M0 136H100A50 50 0 1 0 88.3 168.1", w: 100 },
  f: { d: "M28 186V70A30 30 0 0 1 58 40H76M0 86H68", w: 76 },
  g: { d: "M0 136A50 50 0 1 1 100 136A50 50 0 1 1 0 136M100 86V200C100 236 74 248 50 248C32 248 16 240 8 228", w: 100 },
  h: { d: "M0 40V186M0 132A46 46 0 0 1 92 132V186", w: 92 },
  i: { d: "M0 86V186M0 44L0 44.01", w: 0 },
  j: { d: "M0 86V220C0 240 -8 248 -26 248M0 44L0 44.01", w: 0 },
  k: { d: "M0 40V186M72 86L4 148M34 122L76 186", w: 76 },
  m: { d: "M0 86V186M0 126A40 40 0 0 1 80 126V186M80 126A40 40 0 0 1 160 126V186", w: 160 },
  n: { d: "M0 86V186M0 132A46 46 0 0 1 92 132V186", w: 92 },
  o: { d: "M0 136A50 50 0 1 1 100 136A50 50 0 1 1 0 136", w: 100 },
  p: { d: "M0 86V246M0 136A50 50 0 1 1 100 136A50 50 0 1 1 0 136", w: 100 },
  r: { d: "M0 186V124A38 38 0 0 1 38 86H48", w: 48 },
  s: { d: "M90 100C78 86 48 82 28 88C6 95 6 124 30 131L68 141C94 148 94 178 70 184C50 190 18 188 6 172", w: 92 },
  t: { d: "M28 40V156A30 30 0 0 0 58 186H74M0 86H68", w: 74 },
}

/** Sözcük: `x`ten başlayarak harflerin yolu (tek `d`) ve sağ kenar (orta çizgi). */
export function productPath(word, x = 0) {
  const segs = []
  let cursor = x
  for (const ch of String(word).toLowerCase()) {
    const g = GLYPHS[ch]
    if (!g) continue
    segs.push({ d: g.d, x: cursor })
    cursor += g.w + GAP
  }
  return { segs, right: cursor - GAP }
}
