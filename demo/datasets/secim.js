// Veri seti kayıt defteri: bir ANA set ve altı sektör seti. Kişilerin adı ve unvanı hepsinde aynıdır
// (demo/persona.js); müşteriler, ürünler, takvim, posta, görevler, akış ve grubun üç üretim şirketinin adı
// (packages/tyro-world/src/companies.js) sektöre uyar.
export const DATASETS = [
  {
    id: "ana",
    icon: "layers",
    label: { tr: "Ana veri seti", en: "Main dataset" },
    desc: { tr: "Karma, genel B2B satış çalışma alanı", en: "Mixed, general B2B sales workspace" },
  },
  {
    id: "beyaz-esya",
    icon: "washing",
    label: { tr: "Beyaz Eşya", en: "Home Appliances" },
    desc: { tr: "Bayi ve zincir mağaza satışı, kampanya dönemleri", en: "Dealer and retail-chain sales, campaign seasons" },
  },
  {
    id: "teknoloji",
    icon: "cpu",
    label: { tr: "Teknoloji", en: "Technology" },
    desc: { tr: "Kurumsal yazılım ve donanım satışı", en: "Enterprise software and hardware sales" },
  },
  {
    id: "tarim",
    icon: "wheat",
    label: { tr: "Tarım", en: "Agriculture" },
    desc: { tr: "Tohum, gübre ve hasat dönemi satışları", en: "Seed, fertiliser and harvest-season sales" },
  },
  {
    id: "otomotiv",
    icon: "car",
    label: { tr: "Otomotiv", en: "Automotive" },
    desc: { tr: "Yedek parça, yetkili servis ve filo satışı", en: "Spare parts, service networks and fleet sales" },
  },
  {
    id: "gida-icecek",
    icon: "food",
    label: { tr: "Gıda & İçecek", en: "Food & Beverage" },
    desc: { tr: "Market zincirleri, HoReCa ve ihracat", en: "Retail chains, HoReCa and export" },
  },
  {
    id: "saglik",
    icon: "health",
    label: { tr: "Sağlık & İlaç", en: "Healthcare & Pharma" },
    desc: { tr: "Hastane, eczane ve ilaç dağıtım kanalı", en: "Hospital, pharmacy and distribution channels" },
  },
]

export const DEFAULT_ID = "ana"
const KEY = "demo-dataset"
const valid = (id) => DATASETS.some((d) => d.id === id)

/** Adres (`?set=tarim`) önce, sonra son seçim, yoksa ana set. */
export function pickDatasetId() {
  try {
    const q = new URLSearchParams(window.location.search).get("set")
    if (valid(q)) {
      window.localStorage.setItem(KEY, q)
      return q
    }
  } catch {
    /* depo yok: varsayılana düş */
  }
  try {
    const saved = window.localStorage.getItem(KEY)
    if (valid(saved)) return saved
  } catch {
    /* depo yok */
  }
  return DEFAULT_ID
}

// Veri setine bağlı her şey (önbellekler, sohbet dökümü, favoriler) silinir; tercihler (tema, palet,
// dil) ve alt uygulamaların kendi kayıtları (her set ayrı anahtarda) kalır. Set değişince sayfa baştan yüklenir: en sağlam yol.
const KEEP = /^(tyro-(theme|palette|locale|locale-v2|word-color)|demo-|tyro(forecast|stock|sign|trade|project|franchise|admin)\b)/

export function switchDataset(id) {
  if (!valid(id)) return
  try {
    window.sessionStorage.clear()
    for (const k of Object.keys(window.localStorage)) if (!KEEP.test(k)) window.localStorage.removeItem(k)
    window.localStorage.setItem(KEY, id)
  } catch {
    /* depo yok: adres parametresi yeter */
  }
  const url = new URL(window.location.href)
  url.searchParams.set("set", id)
  // Adresteki süzgeç ve açık kayıt eski setindir: yalnız sayfa kalır
  url.hash = url.hash.split("?")[0].split("/").slice(0, 2).join("/")
  window.location.assign(url.toString())
}
