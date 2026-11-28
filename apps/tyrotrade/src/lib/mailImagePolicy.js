/**
 * Postanın gömülü görsellerinin indirme ilkesi (`lib/mailImages`): kart kapağı (`hero`) ve okuyucu
 * gövdesi (`body`). tyroAI'daki `feedPolicy` › `FEED`in yalnız posta görsellerini ilgilendiren kısmı.
 */
const IMAGE_TYPES = [
  "image/png",
  "image/x-png",
  "image/jpeg",
  "image/jpg",
  "image/pjpeg",
  "image/gif",
  "image/webp",
  "image/bmp",
  "image/avif",
]

export const FEED = {
  /** Kapak: tek görsel, ayraç pikseli ve imza logosu kapak olmasın; büyüğü kart boyuna küçültülür. */
  hero: { limit: 1, minBytes: 8_000, maxBytes: 8_000_000, shrinkAbove: 500_000, types: IMAGE_TYPES },
  /** Gövde: postanın kendi görselleri; toplam bayt freni tek `srcDoc` dizesi şişmesin diye. */
  body: { limit: 40, minBytes: 0, maxBytes: 8_000_000, totalBytes: 24_000_000, types: IMAGE_TYPES },
}
