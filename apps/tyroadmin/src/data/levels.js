// Düzeyler, azdan çoğa. Sıra ortak defterdeki LEVELS ile aynıdır (tyroYonetim.js).
import { LEVELS } from "@tyro/brand/tyroYonetim.js"

const TEXT = { yok: ["Yok", "Menüsünde görünmez"], gorur: ["Görür", "Açar ve okur, değiştiremez"], duzenler: ["Düzenler", "Kayıt ekler, değiştirir"], yonetir: ["Yönetir", "Ayarlarını da değiştirir"] }
export const LEVEL = LEVELS.map((id, rank) => ({ id, rank, label: TEXT[id][0], does: TEXT[id][1] }))
export const level = (id) => LEVEL.find((l) => l.id === id) ?? LEVEL[0]
export const rank = (id) => LEVELS.indexOf(id)
