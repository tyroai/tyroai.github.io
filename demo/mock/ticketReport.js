// tyro Ticket raporunun (yol `/tyro-ticket`) sahte talepleri: kurgusal grubun BT talepleri, 2025 Eylül'ünden
// bugüne. Her ay kendi tohumundan üretilir: aynı talep her okumada aynı numara, saat ve sonuçla gelir;
// "bugün"den sonrası verilmez, süresi dolmamış talep açık görünür. Satır sırası `rows.ts` › Row ile aynı.
import { company } from "../../packages/tyro-world/src/companies.js"
import { EVERYONE } from "../org.js"
import { DAY, HOUR, MIN, seeded } from "../time.js"

const FIRST_DAY = "2025-09-01"
const TR = 3 * HOUR // Türkiye saati (UTC+3)
const FLAG = { open: 1, reopened: 2, handed: 4, happy: 16, unhappy: 32, crew: 64, it: 128 }
const ERR = { asset: 1, delivery: 2, ledger: 4, workflow: 8, access: 16 }
const TOPIC = { other: 0, access: 1, finance: 2, system: 3, security: 4, workflow: 5, purchase: 6, stock: 7, integration: 8 }

const TEAM = {
  support: "Sistem Destek / System Support",
  identity: "Kimlik ve Erişim / Identity and Access",
  finance: "Kurumsal Sistemler Finans / Enterprise Systems Finance",
  supply: "Kurumsal Sistemler Tedarik / Enterprise Systems Supply Chain",
  network: "Ağ ve Altyapı / Network and Infrastructure",
  security: "Siber Güvenlik / Cybersecurity",
  software: "Yazılım Geliştirme / Software Development",
  data: "Veri ve Raporlama / Data and Reporting",
}
const AGENTS = {
  support: ["Cem Sönmez", "Elvan Gür", "Gökhan Yurt", "Volkan Demirci"],
  identity: ["İpek Uslu", "Elvan Gür", "Aslı Turan"],
  finance: ["Sibel Kurt", "Oğuz Tekin", "Pınar Ilgaz"],
  supply: ["Umut Bayram", "Okan Yavuz", "Fulya Çetin"],
  network: ["Tolga Ergin", "Serkan Aydoğan", "Batuhan Öz"],
  security: ["Sinan Avcı", "Emir Doğan"],
  software: ["Elif Kaya", "Ceren Aksu", "Uğur Coşkun"],
  data: ["Defne Aras", "Gökay Uz"],
}

// [form, konu, servis, ekip, ağırlık, tipik saat, ERP hatası, hatanın payı]
const FORMS = [
  ["ERP Yetki Talebi", "access", "ERP - Yetki ve Rol", "identity", 9, 3, "access", 0.9],
  ["Şifre Sıfırlama Talebi", "access", "Kimlik ve Erişim", "identity", 8, 0.4],
  ["Paylaşılan Klasör Yetki Talebi", "access", "Dosya Sunucusu", "identity", 4, 2],
  ["Yeni Kullanıcı Açılış Talebi", "access", "Kimlik ve Erişim", "identity", 3, 6],
  ["Rapor Erişim Talebi", "access", "Veri Ambarı ve Raporlar", "data", 4, 4],
  ["Günlük Deftere Nakil Hatası", "finance", "ERP - Finans ve Muhasebe", "finance", 7, 9, "ledger", 0.35],
  ["Sabit Kıymet Kayıt Sorunu", "finance", "ERP - Finans ve Muhasebe", "finance", 4, 14, "asset", 1],
  ["e-Defter ve Beyan Hatası", "finance", "ERP - Finans ve Muhasebe", "finance", 4, 20, "ledger", 1],
  ["Fatura Eşleştirme Sorunu", "finance", "ERP - Finans ve Muhasebe", "finance", 5, 11],
  ["Bilgisayar Arıza Bildirimi", "system", "Bilgisayar ve Donanım", "support", 6, 5],
  ["VPN Bağlantı Sorunu", "system", "VPN ve Uzaktan Erişim", "network", 6, 2.5],
  ["E-posta ve Takvim Sorunu", "system", "E-posta ve Takvim", "support", 5, 2],
  ["Şüpheli E-posta Bildirimi", "security", "E-posta Güvenliği", "security", 4, 1],
  ["Güvenlik Yazılımı Uyarısı", "security", "Uç Nokta Güvenliği", "security", 3, 6],
  ["Onay Akışı Takılma Sorunu", "workflow", "ERP - İş Akışı", "supply", 6, 7, "workflow", 1],
  ["Satın Alma Siparişi Hatası", "purchase", "ERP - Satın Alma", "supply", 5, 10, "delivery", 0.35],
  ["Teslimat Yüzdesi Düzeltme Talebi", "purchase", "ERP - Satın Alma", "supply", 3, 5, "delivery", 1],
  ["Stok Sayım Farkı Sorunu", "stock", "ERP - Stok ve Depo", "supply", 4, 16],
  ["İrsaliye Oluşturma Sorunu", "stock", "ERP - Stok ve Depo", "supply", 4, 8],
  ["Entegrasyon Aktarım Hatası", "integration", "Entegrasyon Katmanı", "software", 4, 18],
  ["CRM Kayıt Düzeltme Talebi", "other", "CRM", "software", 4, 6],
  ["Yazıcı Tanımlama Talebi", "other", "Yazıcı", "support", 4, 1.5],
  ["Mobil Cihaz Tanımlama Talebi", "other", "Mobil Cihaz", "support", 2, 5],
  ["Toplantı Odası Ekipman Sorunu", "other", "Toplantı Odaları", "support", 2, 2],
]
// Ani artış: her hafta bir form öne çıkar (haftanın ilk dört gününde).
const WAVES = [12, 10, 18, 5, 19, 23, 14, 11, 15, 8]
const WAVE_SIZE = 9

const cast = (department) => EVERYONE.filter((p) => p.department === department).map((p) => p.displayName)
const MAKER = company("TYBO").short, CHEM = company("TYYK").short
// [departman, bağlı olduğu yer, şirket, ülke, ağırlık, kişiler, öne çıkan konular]
const DEPTS = [
  ["Muhasebe", "TYRO Lojistik", "TYRO Lojistik", "TR", 17, ["Selma Bozkurt", "Ercan Tuna", "Buse Yalın", "Tarık Öner", "Filiz Sancak", "Nihal Ergün"], { finance: 9, workflow: 2 }],
  ["Finans", "TYRO Tech", "TYRO Tech", "TR", 8, ["Can Yıldız", "Pelin Kocabaş", "Murat Engin"], { finance: 7, access: 2 }],
  ["Satış", "TYRO Tech", "TYRO Tech", "TR", 14, cast("Satış"), { other: 3, access: 2, system: 2 }],
  ["Satın Alma", MAKER, MAKER, "TR", 11, ["Betül Şimşek", "Cihan Altay", "Nur Özkan", "Rüya Taner"], { purchase: 9, workflow: 4 }],
  ["Depo ve Sevkiyat", "TYRO Lojistik", "TYRO Lojistik", "TR", 12, ["Hasan Uçar", "Rıza Çam", "Songül Ateş", "Erdal Kılınç", "Vedat Koral"], { stock: 9, system: 2 }],
  ["Operasyon", "TYRO Tech", "TYRO Tech", "TR", 7, cast("Operasyon"), { stock: 4, integration: 4 }],
  ["Bayi Ağı", MAKER, MAKER, "TR", 9, ["Gül Arman", "Koray Dinç", "Yeliz Bora", "Sarp Uygun"], { system: 5, other: 3 }],
  ["Üretim Planlama", CHEM, CHEM, "TR", 7, ["Metin Kural", "Esra Gündüz", "Taner Soylu"], { stock: 3, integration: 5 }],
  ["Dış Ticaret", "TYRO Denizcilik", "TYRO Denizcilik", "AE", 7, ["Lale Vural", "Adem Sarp", "Dilara Eken"], { purchase: 3, access: 3, security: 2 }],
  ["Finans", "TYRO Denizcilik", "TYRO Denizcilik", "NL", 4, ["Eva Lind", "Tomas Berg"], { finance: 6 }],
  ["Pazarlama", "TYRO Tech", "TYRO Tech", "TR", 5, cast("Pazarlama"), { other: 3, system: 2, security: 3 }],
  ["İnsan Kaynakları", "TYRO Tech", "TYRO Tech", "TR", 4, cast("İnsan Kaynakları"), { access: 5 }],
  ["Ürün", "TYRO Tech", "TYRO Tech", "TR", 4, ["Deniz Arslan", "Elif Kaya", "Defne Aras"], { integration: 5, access: 2 }],
  ["Bakım", "TYRO Enerji", "TYRO Enerji", "TR", 4, ["Orhan Tetik", "Sevda Kaymaz"], { system: 5, stock: 2 }],
  ["TYRO Holding", "", "TYRO Holding", "TR", 2, ["Haluk Erim", "Alper Güler"], { workflow: 4 }],
  ["Hukuk", "TYRO Holding", "TYRO Holding", "TR", 2, ["Ceyda Alkan"], { access: 3 }],
  ["Sistem Destek", "Bilgi Teknolojileri", "TYRO Tech", "TR", 4, ["Cem Sönmez", "Elvan Gür", "Gökhan Yurt"], { system: 3, security: 2 }],
]
const CREW = new Set(["Selma Bozkurt", "Ercan Tuna", "Buse Yalın", "Tarık Öner", "Filiz Sancak"])

/** Ağırlıklı seçim. */
function draw(rnd, list, weightOf) {
  const total = list.reduce((n, x) => n + weightOf(x), 0)
  let at = rnd() * total
  for (const x of list) {
    at -= weightOf(x)
    if (at < 0) return x
  }
  return list[list.length - 1]
}
/** Listenin başındakiler daha sık gelir: tekrar edenler hep aynı birkaç kişi. */
const early = (rnd, list) => list[Math.floor(rnd() ** 1.7 * list.length)]
const gauss = (rnd) => (rnd() + rnd() + rnd() + rnd() - 2) * 1.75

const monthIndex = (key) => (Number(key.slice(0, 4)) - 2025) * 12 + Number(key.slice(5, 7)) - 9

/**
 * Zamanla değişen konular: muhasebe eğitimi (2026 Şubat) defter ve kıymet hatalarını azalttı, onay akışı
 * düzeldi; veri aktarımı ve güvenlik bildirimleri arttı. Yaz ayları sakin, yıl sonu yoğun.
 */
function trend(topic, m) {
  const after = Math.min(1, Math.max(0, (m - 5) / 5))
  if (topic === "finance") return 1.35 - 0.6 * after
  if (topic === "workflow") return 1.25 - 0.4 * after
  if (topic === "integration") return 0.75 + 0.6 * after
  if (topic === "security") return 0.8 + 0.5 * after
  return 1
}
/** Muhasebe eğitimi: eğitimden sonra ekibin payı da azalır. */
const share = (dept, m) => dept[4] * (dept[0] === "Muhasebe" ? 1.4 - 0.7 * Math.min(1, Math.max(0, (m - 5) / 5)) : 1)
const SEASON = [1.05, 1.02, 1.08, 1.2, 1.15, 0.98, 1.05, 0.96, 0.95, 0.92, 0.8, 0.78]

function ticket(rnd, at, m, wave) {
  const dept = draw(rnd, DEPTS, (d) => share(d, m))
  const [deptName, under, company, country, , people, likes] = dept
  const form = wave ?? draw(rnd, FORMS, (f) => f[4] * (likes[f[1]] ?? 0.6) * trend(f[1], m))
  const [name, topic, service, team, , typical, error, part = 0] = form
  const formless = !wave && rnd() < 0.27
  // Eğitimden sonra çözüm hızlandı; yıl geçtikçe biraz daha.
  let hours = typical * Math.exp(gauss(rnd) * 0.9) * (1.15 - Math.min(0.3, m * 0.018))
  const fate = rnd()
  if (fate < 0.014) hours = 24 * (35 + rnd() * 90)
  else if (fate < 0.085) hours = 80 + rnd() * 260
  hours = Math.max(0.1, Math.round(hours * 10) / 10)
  const vote = rnd()
  const person = early(rnd, people)
  return {
    at,
    hours,
    dept: deptName,
    under,
    person,
    topic: TOPIC[topic],
    form: formless ? "" : name,
    team: TEAM[team],
    flags:
      (rnd() < 0.045 ? FLAG.reopened : 0) |
      (rnd() < (formless ? 0.33 : 0.17) ? FLAG.handed : 0) |
      (vote < 0.255 ? FLAG.happy : vote < 0.275 ? FLAG.unhappy : 0) |
      (CREW.has(person) ? FLAG.crew : 0) |
      (under === "Bilgi Teknolojileri" ? FLAG.it : 0),
    errors: error && rnd() < part ? ERR[error] : 0,
    service: formless && rnd() < 0.3 ? "" : service,
    agent: rnd() < 0.03 ? "" : early(rnd, AGENTS[team]),
    country: rnd() < 0.05 ? "" : country,
    company: rnd() < 0.1 ? "" : company,
  }
}

/** Gün içi an: mesai 08.30–18.00, öğleden önce daha yoğun (Türkiye saati). */
const clock = (rnd, day) => day - TR + Math.round((8.5 + 9.5 * rnd() ** 1.25) * 60) * MIN

const months = new Map()
/** Ayın bütün talepleri, açılış sırasıyla ve numarasıyla (gelecektekiler dahil). */
function monthOf(key) {
  if (months.has(key)) return months.get(key)
  const m = monthIndex(key)
  const rnd = seeded(`tyro-ticket-${key}`)
  for (let i = 0; i < 12; i++) rnd()
  const list = []
  const from = Date.parse(`${key}-01T00:00:00Z`)
  const to = Date.UTC(Number(key.slice(0, 4)), Number(key.slice(5, 7)), 1)
  for (let day = from; day < to; day += DAY) {
    const wd = (new Date(day).getUTCDay() + 6) % 7
    const load = wd > 4 ? (rnd() < 0.6 ? 1 : 0) : Math.round((5.2 + rnd() * 4 + (wd === 0 ? 1.6 : 0)) * SEASON[(m + 12) % 12])
    for (let k = 0; k < load; k++) list.push(ticket(rnd, clock(rnd, day), m, null))
    if (wd < 4) {
      const week = Math.floor((day / DAY + 3) / 7)
      const wave = FORMS[WAVES[week % WAVES.length]]
      const n = Math.floor(WAVE_SIZE / 4) + (wd === 0 ? WAVE_SIZE % 4 : 0)
      for (let k = 0; k < n; k++) list.push(ticket(rnd, clock(rnd, day), m, wave))
    }
  }
  list.sort((a, b) => a.at - b.at)
  list.forEach((r, i) => (r.no = 31000 + m * 400 + i))
  months.set(key, list)
  return list
}

/** `now` anındaki hâliyle satır: bitiş anı gelmediyse açık. */
function rowOf(r, now) {
  const open = r.at + r.hours * HOUR > now
  // Açık talebe oy verilmez, yeniden açılmış sayılmaz.
  const flags = open ? (r.flags & ~(FLAG.happy | FLAG.unhappy | FLAG.reopened)) | FLAG.open : r.flags
  return [
    r.no, Math.floor(r.at / MIN), open ? -1 : r.hours, r.dept, r.person, r.topic, r.form, r.team, flags, r.errors,
    r.service, r.agent, r.country, r.under, r.company,
  ]
}

const keyOf = (t) => new Date(t + TR).toISOString().slice(0, 7)
function* keys(from, to) {
  let [y, mo] = from.split("-").map(Number)
  for (;;) {
    const key = `${y}-${String(mo).padStart(2, "0")}`
    if (key > to) return
    yield key
    if (++mo > 12) [y, mo] = [y + 1, 1]
  }
}

const DAY_RE = /^20\d\d-\d\d-\d\d$/

/** `tibot-rows`: bir ay (`from`, `to`) ya da son okumadan beri açılan ve kapanan (`since`). */
export function readTicketRows(query, now = Date.now()) {
  const since = query.get("since")
  const from = query.get("from") ?? ""
  let list
  if (since) {
    const t = Date.parse(since)
    if (Number.isNaN(t)) return { status: 400, body: { error: "bad" } }
    list = [...keys(FIRST_DAY.slice(0, 7), keyOf(now))]
      .flatMap(monthOf)
      .filter((r) => r.at <= now && (r.at >= t || (r.at + r.hours * HOUR >= t && r.at + r.hours * HOUR <= now)))
  } else {
    if (!DAY_RE.test(from) || from < FIRST_DAY) return { status: 400, body: { error: "bad" } }
    list = monthOf(from.slice(0, 7)).filter((r) => r.at <= now)
  }
  return {
    status: 200,
    body: {
      rows: list.map((r) => rowOf(r, now)),
      next: null,
      asOf: new Date(now).toISOString(),
      method: { labelled: 1240, accuracy: 86 },
    },
  }
}
