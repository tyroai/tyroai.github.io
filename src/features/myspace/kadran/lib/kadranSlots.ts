/**
 * Kadran düzeninin panoları (saf): her sahnenin varsayılan kartları ve kayıt anahtarı. Sahneler
 * düzeninin panolarına dokunulmaz — Kadran'ın her sahnesi kendi kaydında; kişinin Kadran'da
 * yaptığı yerleşim Sahneler'e taşmaz.
 *
 * Varsayılan, kişinin Sahneler'deki aynı sahnesinin kartlarıdır (ürün sahibi: "normal düzendeki
 * sahne kartları"): karşılama kartı çıkar (yerini kadran alır), soru kutusu kayıtta kalır ama
 * çizilmez (sohbet kadran kartının içinde), yalnız ilk ekrana sığanlar alınır — kadranın sağında
 * iki dar kart, altında dört sütunluk tek sıra (`fitKadran`). Fazlası katalogda durur.
 */
export type Slot = [id: string, zone: "left" | "main", wide?: boolean]
export interface LayoutItem {
  id: string
  zone?: string
  wide?: boolean
  stack?: string[]
}

// Kadran kartı ana bölgede: genişlik seçeneği onun boyu — dar = Büyük (üç sütun), geniş = Tam
// (dört sütun; sağdaki kartlar alt sıraya iner).
const HERO: Slot[] = [
  ["ask", "left"],
  ["tyro-kadran", "main"],
]
// Kadranın yanında ve altında kalan yer, sütun olarak: sağda 1 + 1, altta 4.
const ROOM = 6
// Kadran'a girmeyenler: karşılama (kadran onun yerinde), soru kutusu (kartın içinde).
const SKIP = new Set(["tyro-welcome", "ask", "tyro-kadran"])

/**
 * Sahnenin kartlarından ilk ekrana sığanlar, sırası korunarak: dar kart bir, geniş kart iki
 * sütun; toplam altı sütun. Geniş kart en çok ikidir (alttaki dört sütunluk sıraya ikisi sığar)
 * ve sağdaki iki yuva için dar kartlara yer kalır. Yığın, görünen kartıyla tek kart sayılır.
 */
export function fitKadran(items: LayoutItem[]): Slot[] {
  const out: Slot[] = [...HERO]
  let wide = 0
  let narrow = 0
  for (const x of items) {
    const id = Array.isArray(x.stack) ? x.stack[0] : x.id
    if (!id || SKIP.has(id)) continue
    if (x.wide) {
      if (2 * (wide + 1) + narrow > ROOM || wide >= 2) continue
      wide += 1
      out.push([id, "main", true])
    } else {
      if (2 * wide + narrow + 1 > ROOM) continue
      narrow += 1
      out.push([id, "main"])
    }
  }
  return out
}

/**
 * Mesai'nin (kimliği "day") Kadran varsayılanı — ürün sahibinin düzeni: kadran (üç sütun × iki
 * sıra), sağında üstte sıradaki toplantı, altta yardım kartı; altında Toplantı ritmin ve Bugünün görevleri
 * (ikişer sütun). TYRO brifingi yok: içeriği kadranın Özet'inde; isteyen katalogdan ekler.
 */
export const MESAI: Slot[] = [
  ...HERO,
  ["next-meeting", "main"],
  ["help", "main"],
  ["rhythm", "main", true],
  ["focus", "main", true],
]

/**
 * Kadran'daki sahnenin kayıt anahtarı (Sahneler'inkinden ayrı). v2: sahne kartlarından kurulur;
 * Mesai v4: kendi varsayılanı (`MESAI`; v4'te sıradaki toplantı yardım kartının üstünde) herkese
 * görünsün diye eski kayıtlar bırakıldı.
 */
export const kadranKey = (scene: string): string =>
  scene === "day" ? "tyro-kadran-scene-day-v4" : `tyro-kadran-scene-${scene}-v2`
