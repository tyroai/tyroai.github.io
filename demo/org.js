// Kurgusal organizasyon: her veri setinde ve bütün tyro uygulamalarında AYNI kişiler. Ad, unvan, telefon, şehir ve yönetici
// ortak kadrodan okunur (packages/tyro-world/src/roster.js); posta, toplantı ve görev içeriği sektöre göre değişir.
// Tüm kişiler uydurmadır.
import { firmOf, officeLine, officeOf } from "../packages/tyro-world/src/offices.js"
import { person as kadro } from "../packages/tyro-world/src/roster.js"
import { GROUP_COMPANIES } from "./fictional.mjs"
import { PERSONA, TENANT_ID } from "./persona.js"

const guid = (n) => `a7c1e0${String(n).padStart(2, "0")}-3b5d-4f60-9a1c-${String(1000 + n).padStart(12, "0")}`

export const ascii = (s) =>
  String(s)
    .toLocaleLowerCase("tr")
    .replace(/ç/g, "c")
    .replace(/ğ/g, "g")
    .replace(/ı/g, "i")
    .replace(/ö/g, "o")
    .replace(/ş/g, "s")
    .replace(/ü/g, "u")

export const slug = (s) => ascii(s).replace(/[^a-z0-9]+/g, "")

/** Ad, unvan, telefon, şehir ve yönetici ortak kadrodan; burada yalnız kişinin dizin kimliği verilir. */
function person(n, displayName) {
  const k = kadro(displayName)
  const office = officeOf(k)
  const firm = firmOf(k)
  return {
    id: guid(n),
    displayName,
    givenName: k.first,
    surname: k.last,
    mail: k.mail,
    userPrincipalName: k.mail,
    jobTitle: k.role,
    department: k.dept,
    companyId: firm,
    companyName: GROUP_COMPANIES[firm],
    officeLocation: officeLine(office),
    city: k.city,
    since: k.since,
    mobilePhone: k.phone,
    businessPhones: [office.phone],
    initials: `${k.first[0]}${k.last[0] ?? ""}`,
    tenantId: TENANT_ID,
  }
}

const me = {
  id: PERSONA.id,
  displayName: PERSONA.displayName,
  givenName: PERSONA.givenName,
  surname: PERSONA.surname,
  mail: PERSONA.mail,
  userPrincipalName: PERSONA.userPrincipalName,
  jobTitle: PERSONA.jobTitle,
  department: PERSONA.department,
  companyName: PERSONA.companyName,
  officeLocation: PERSONA.officeLocation,
  mobilePhone: PERSONA.mobilePhone,
  businessPhones: PERSONA.businessPhones,
  initials: PERSONA.initials,
  companyId: "TYTC",
  city: PERSONA.city,
  since: kadro(PERSONA.displayName).since,
}

/** Ömer'in yöneticisi. */
export const MANAGER = person(1, "Selin Aydın")

/** Ömer'in doğrudan raporları (satış ekibi). */
export const REPORTS = [
  person(11, "Zeynep Acar"),
  person(12, "Kaan Özdemir"),
  person(13, "Derya Çelik"),
  person(14, "Onur Polat"),
  person(15, "Gizem Tunç"),
]

/** Diğer bölümlerden iş arkadaşları. */
export const COLLEAGUES = [
  person(21, "Can Yıldız"),
  person(22, "Mert Aksoy"),
  person(23, "Emre Şahin"),
  person(24, "Ayşe Demir"),
  person(25, "Deniz Arslan"),
  person(26, "Elif Kaya"),
]

/** Genel müdür (Selin Aydın'ın yöneticisi; organizasyon şemasının tepesi). */
export const EXEC = person(2, "Haluk Erim")

/** Diğer bölümlerden ek kişiler (rehber, organizasyon şeması, BT destek kadrosu). */
export const MORE = [
  person(31, "Tuna Erdoğan"),
  person(32, "Melis Sarıçam"),
  person(33, "Pelin Kocabaş"),
  person(34, "Barış Taşkın"),
  person(35, "Seda Önal"),
  person(36, "Cansu Bilgin"),
  person(37, "Yiğit Kaplan"),
  person(38, "Neslihan Duran"),
  person(39, "Alper Güler"),
  person(40, "Tolga Ergin"),
  person(41, "Cem Sönmez"),
  person(42, "Elvan Gür"),
  person(43, "Gökhan Yurt"),
  person(44, "Defne Aras"),
]

export const ME = me
export const EVERYONE = [me, MANAGER, ...REPORTS, ...COLLEAGUES, EXEC, ...MORE]

/** Kişinin yöneticisi (organizasyon şeması): genel müdür → direktör/müdürler → uzmanlar. */
const MANAGER_OF = new Map(EVERYONE.map((p) => [p.id, EVERYONE.find((x) => x.displayName === kadro(p.displayName).boss) ?? null]))

export const managerOf = (p) => MANAGER_OF.get(p.id) ?? null
export const reportsOf = (p) => EVERYONE.filter((x) => MANAGER_OF.get(x.id)?.id === p.id)

export const byMail = (mail) =>
  EVERYONE.find((p) => p.mail.toLowerCase() === String(mail ?? "").toLowerCase()) ?? null
export const byId = (id) => EVERYONE.find((p) => p.id === id) ?? null
export const byName = (name) => EVERYONE.find((p) => p.displayName === name) ?? null

/** "Ad Soyad" → e-posta (kadroda yoksa üretir). */
export function mailOf(name) {
  return byName(name)?.mail ?? `${name.toLocaleLowerCase("tr").replace(/\s+/g, ".")}@musteri.example`
}

/** Graph kullanıcı nesnesi (alan seçimi yok: uygulama istediğini okur). */
export function graphUser(p) {
  return {
    "@odata.type": "#microsoft.graph.user",
    id: p.id,
    displayName: p.displayName,
    givenName: p.givenName,
    surname: p.surname,
    mail: p.mail,
    userPrincipalName: p.userPrincipalName,
    jobTitle: p.jobTitle,
    department: p.department,
    companyName: p.companyName,
    officeLocation: p.officeLocation,
    mobilePhone: p.mobilePhone,
    businessPhones: p.businessPhones,
    preferredLanguage: "tr-TR",
  }
}

/**
 * Veri seti metnindeki kişi tanımı → { name, address, org?, internal? }.
 * "Selin Aydın" kadrodadır; "Hakan Öz (Anadolu Ev)" dış müşteri kişisidir (adres alan adı firmadan
 * üretilir, hep `.example`); nesne verilirse olduğu gibi alınır.
 */
export function resolvePerson(spec) {
  if (spec && typeof spec === "object") {
    return { name: spec.name, address: spec.address ?? `${slug(spec.name)}@musteri.example`, org: spec.org }
  }
  const m = String(spec).match(/^(.*?)\s*(?:\((.*)\))?$/)
  const name = m[1].trim()
  const org = m[2]?.trim()
  const known = byName(name)
  if (known) return { name: known.displayName, address: known.mail, internal: true }
  const [first, ...rest] = name.split(/\s+/)
  return { name, address: `${ascii(first)}.${ascii(rest.join(""))}@${org ? slug(org) : "musteri"}.example`, org }
}
