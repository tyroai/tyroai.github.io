// Demo evreninin kurgusal sabitleri: sync betiği bunlarla gerçek kurum verisinin yerini doldurur.
// Hepsi uydurmadır; gerçek bir şirket, kişi ya da sistemle ilgisi yoktur.

import { COMPANIES } from "../packages/tyro-world/src/companies.js"

const legal = (name) => name.toLocaleUpperCase("tr")

/** Kurgusal şirketler grubu: ERP "yansıtma şirketleri" listesi (kod → unvan). Tek kaynak ortak dünya. */
export const GROUP_COMPANIES = Object.fromEntries(COMPANIES.map((c) => [c.id, legal(c.name)]))

/** Şirket KISA ADLARI: kod → [ekranda yazılan ad, ERP'deki tam ünvan]. */
export const GROUP_SHORT_NAMES = Object.fromEntries(COMPANIES.map((c) => [c.id, [c.short, legal(c.name)]]))

/** Dünya saati: kurgusal grubun "ofis" şehirleri (kaynaktaki gerçek konum listesinin yerine). */
export const OFFICE_CITIES_JS = `export const OFFICE_CITIES = [
  {
    id: "istanbul",
    tz: "Europe/Istanbul",
    cc: "TR",
    names: { tr: "İstanbul", en: "Istanbul", ru: "Стамбул", ar: "إسطنبول" },
  },
  {
    id: "chicago",
    tz: "America/Chicago",
    cc: "US",
    names: { tr: "Chicago", en: "Chicago", ru: "Чикаго", ar: "شيكاغو" },
  },
  {
    id: "amsterdam",
    tz: "Europe/Amsterdam",
    cc: "NL",
    names: { tr: "Amsterdam", en: "Amsterdam", ru: "Амстердам", ar: "أمستردام" },
  },
  {
    id: "dubai",
    tz: "Asia/Dubai",
    cc: "AE",
    names: { tr: "Dubai", en: "Dubai", ru: "Дубай", ar: "دبي" },
  },
  {
    id: "shanghai",
    tz: "Asia/Shanghai",
    cc: "CN",
    names: { tr: "Şanghay", en: "Shanghai", ru: "Шанхай", ar: "شنغهاي" },
  },
]
`
