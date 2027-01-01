const BASE = `${import.meta.env.BASE_URL}tyro-advance/expense/`

const QUICK = [
  ["Yemek (Yurtiçi)", "meal"],
  ["Konaklama (Yurtiçi)", "hotel"],
  ["Ulaşım (Yurtiçi)", "transport"],
  ["Uçuş rezervasyon", "flight"],
  ["Taşıt akaryakıt", "fuel"],
  ["Taşıt otopark", "parking"],
  ["Temsil ağırlama yemek", "hospitality"],
  ["Eğitim giderleri", "training"],
]
const MORE = [
  ["Yemek (Yurtdışı)", "meal"],
  ["Seyahat yemek (Yurtiçi)", "meal"],
  ["Fazla mesai yemek", "meal"],
  ["Departman yemek ekip", "meal"],
  ["Konaklama (Yurtdışı)", "hotel"],
  ["Otel rezervasyon", "hotel"],
  ["Ağırlama ve konaklama", "hotel"],
  ["Ulaşım (Yurtdışı)", "transport"],
  ["Fazla mesai ulaşım", "transport"],
  ["Diğer temsil ağırlama", "hospitality"],
  ["Kargo (Yurtiçi)", "cargo"],
  ["Kargo (Yurtdışı)", "cargo"],
  ["Kırtasiye", "stationery"],
  ["Sertifika", "training"],
]
const BY_NAME = new Map([...QUICK, ...MORE])

export function quickCategories(all) {
  return QUICK.filter(([name]) => all.includes(name)).map(([name, file]) => ({
    value: name,
    name: name.replace(/\s*\(Yurtiçi\)$/, ""),
    tip: name,
    src: `${BASE}${file}.webp`,
  }))
}

export const categoryArt = (name) => (BY_NAME.has(name) ? `${BASE}${BY_NAME.get(name)}.webp` : null)

export const ART_CATEGORIES = [...BY_NAME.keys()]
