// Kurgusal dünyanın tyro Sign'a özgü kısmı. Kişi ve şirketler @tyro/world'den; tarihler bugüne göre.
import { COMPANIES, ME, PEOPLE, isWorkday } from "@tyro/world"
import { addDays, hash, iso, rng, slug, today } from "@tyro/ui"

export const T = today()
/** Bugünden n gün ötesi, iso */
export const D = (n) => iso(addDays(T, n))
/** n gün önceki en yakın iş günü */
const W = (n) => { let d = addDays(T, -n); while (!isWorkday(d)) d = addDays(d, -1); return iso(d) }

export const OFFICES = [
  { id: "maslak", city: "İstanbul", country: "Türkiye", zip: "34485", address: "Maslak Mah. Işık Sok. No: 7, Sarıyer / İstanbul", phone: "+90 555 010 00 20" },
  { id: "gebze", city: "Kocaeli", country: "Türkiye", zip: "41400", address: "Organize Sanayi Bölgesi 12. Cad. No: 4, Gebze / Kocaeli", phone: "+90 555 010 00 47" },
  { id: "korfez", city: "Kocaeli", country: "Türkiye", zip: "41780", address: "Liman Yolu Cad. No: 21, Körfez / Kocaeli", phone: "+90 555 010 00 83" },
  { id: "kayseri", city: "Kayseri", country: "Türkiye", zip: "38070", address: "Organize Sanayi Bölgesi 31. Cad. No: 18, Kayseri", phone: "+90 555 010 00 36" },
  { id: "duzce", city: "Düzce", country: "Türkiye", zip: "81100", address: "Beyköy OSB 5. Cad. No: 9, Düzce", phone: "+90 555 010 00 58" },
  { id: "alsancak", city: "İzmir", country: "Türkiye", zip: "35220", address: "Alsancak Mah. Rıhtım Cad. No: 33, Konak / İzmir", phone: "+90 555 010 00 74" },
  { id: "sogutozu", city: "Ankara", country: "Türkiye", zip: "06510", address: "Söğütözü Mah. Rüzgâr Sok. No: 2, Çankaya / Ankara", phone: "+90 555 010 00 29" },
  { id: "manisa", city: "Manisa", country: "Türkiye", zip: "45030", address: "OSB 4. Kısım Kavak Sok. No: 11, Yunusemre / Manisa", phone: "+90 555 010 00 65" },
  { id: "nilufer", city: "Bursa", country: "Türkiye", zip: "16140", address: "Nilüfer Mah. İpek Sok. No: 14, Nilüfer / Bursa", phone: "+90 555 010 00 91" },
  { id: "lara", city: "Antalya", country: "Türkiye", zip: "07230", address: "Lara Mah. Turunç Sok. No: 6, Muratpaşa / Antalya", phone: "+90 555 010 00 52" },
  { id: "samsun", city: "Samsun", country: "Türkiye", zip: "55070", address: "Kıyı Mah. Poyraz Sok. No: 23, İlkadım / Samsun", phone: "+90 555 010 00 38" },
  { id: "antep", city: "Gaziantep", country: "Türkiye", zip: "27060", address: "Fıstıklık Mah. Bakır Sok. No: 8, Şehitkâmil / Gaziantep", phone: "+90 555 010 00 77" },
  { id: "adana", city: "Adana", country: "Türkiye", zip: "01130", address: "Portakal Mah. Seyhan Sok. No: 17, Seyhan / Adana", phone: "+90 555 010 00 44" },
]
export const officeById = (id) => OFFICES.find((o) => o.id === id) ?? OFFICES[0]
export const companyById = new Map(COMPANIES.map((c) => [c.id, c]))

// Marka kaydı: her şirketin varsayılan paleti ve tasarımları
export const BRAND0 = {
  no: 14, at: W(23), required: ["name", "role", "company", "phone", "mail"],
  companies: {
    TYTC: { palette: "muhur", signature: "cizgi", card: "ufuk", art: "demet" }, TYBO: { palette: "lale", signature: "portre", card: "perde", art: "murekkep" },
    TYYK: { palette: "kestane", signature: "ters", card: "damga", art: "dokuma" }, TYIZ: { palette: "zeytin", signature: "pasaport", card: "pencere", art: "topografya" },
    TYLJ: { palette: "safran", signature: "kunye", card: "dikey", art: "halka" }, TYDZ: { palette: "bogaz", signature: "afis", card: "ufuk", art: "dalga" },
    TYEN: { palette: "cini", signature: "muhur", card: "pencere", art: "cini" }, TYHL: { palette: "gece", signature: "fisilti", card: "kolofon", art: "takimyildiz" },
  },
}
/** Marka mühürlerinin geçmişi (en yeni sonda); kullanıcının bastıkları depoda eklenir */
export const BRAND_SEALS0 = [{ no: 12, at: W(240), by: "Yiğit Kaplan", reason: "Yeni ofisler" }, { no: 13, at: W(121), by: "Yiğit Kaplan", reason: "Palet ailesi" }, { no: 14, at: BRAND0.at, by: "Yiğit Kaplan", reason: "Yeni işaretler" }]

const EN = { "Satış Yöneticisi": "Sales Manager", "Genel Müdür": "Chief Executive Officer", "Satış Direktörü": "Sales Director", "Kurumsal Satış Uzmanı": "Corporate Sales Specialist", "Kıdemli Kurumsal Satış Uzmanı": "Senior Corporate Sales Specialist", "Bölge Satış Temsilcisi": "Regional Sales Representative", "Satış Operasyon Uzmanı": "Sales Operations Specialist", "Satış Destek Uzmanı": "Sales Support Specialist", "Kanal Satış Uzmanı": "Channel Sales Specialist", "Kanal Satış Yöneticisi": "Channel Sales Manager", "Müşteri İlişkileri Uzmanı": "Customer Relations Specialist", "Finans Müdürü": "Finance Manager", "Operasyon Müdürü": "Operations Manager", "Pazarlama Müdürü": "Marketing Manager", "İnsan Kaynakları Uzmanı": "Human Resources Specialist", "Ürün Yöneticisi": "Product Manager", "Yapay Zekâ Mühendisi": "AI Engineer", "Bölge Satış Müdürü": "Regional Sales Manager", "Satış Analisti": "Sales Analyst", "Finans Uzmanı": "Finance Specialist", "Lojistik Uzmanı": "Logistics Specialist", "Tedarik Planlama Uzmanı": "Supply Planning Specialist", "Kıdemli Tedarik Planlama Uzmanı": "Senior Supply Planning Specialist", "Dijital Pazarlama Uzmanı": "Digital Marketing Specialist", "Dijital Pazarlama Yöneticisi": "Digital Marketing Manager", "Marka Uzmanı": "Brand Specialist", "İK İş Ortağı": "HR Business Partner", "Hukuk Müşaviri": "Legal Counsel", "BT Altyapı Yöneticisi": "IT Infrastructure Manager", "BT Destek Uzmanı": "IT Support Specialist", "Kıdemli BT Destek Uzmanı": "Senior IT Support Specialist", "Veri Bilimci": "Data Scientist", "Yazılım Geliştirici": "Software Developer", "Kıdemli Yazılım Geliştirici": "Senior Software Developer", "Arayüz Geliştirici": "Frontend Developer", "Veri Mühendisi": "Data Engineer", "İş Analisti": "Business Analyst", "ERP Danışmanı": "ERP Consultant", "Test Mühendisi": "Test Engineer", "Sistem Mimarı": "Systems Architect", "Ürün Tasarımcısı": "Product Designer", "Makine Öğrenmesi Mühendisi": "Machine Learning Engineer", "Ürün Analisti": "Product Analyst", "Kilit Müşteri Yöneticisi": "Key Account Manager", "Muhasebe Uzmanı": "Accounting Specialist", "Hazine Uzmanı": "Treasury Specialist", "Bütçe ve Raporlama Uzmanı": "Budget and Reporting Specialist", "Tahsilat Uzmanı": "Collections Specialist", "Üretim Planlama Şefi": "Production Planning Supervisor", "Üretim Planlama Uzmanı": "Production Planning Specialist", "Depo Müdürü": "Warehouse Manager", "Depo Şefi": "Warehouse Supervisor", "Kalite Uzmanı": "Quality Specialist", "Bakım Mühendisi": "Maintenance Engineer", "Satın Alma Uzmanı": "Procurement Specialist", "Sevkiyat Sorumlusu": "Dispatch Coordinator", "İç İletişim Uzmanı": "Internal Communications Specialist", "Etkinlik Uzmanı": "Events Specialist", "İçerik Editörü": "Content Editor", "Bordro Uzmanı": "Payroll Specialist", "Yetenek Kazanımı Uzmanı": "Talent Acquisition Specialist", "Eğitim Uzmanı": "Training Specialist", "Sözleşme Uzmanı": "Contracts Specialist", "Uyum Uzmanı": "Compliance Specialist", "Bayi Geliştirme Müdürü": "Dealer Development Manager", "Bayi Geliştirme Uzmanı": "Dealer Development Specialist", "Bayi Temsilcisi": "Dealer Representative", "Bayi Eğitim Uzmanı": "Dealer Training Specialist", "Hakediş Uzmanı": "Rebate Specialist", "Müşteri Başarı Uzmanı": "Customer Success Specialist", "Saha Destek Uzmanı": "Field Support Specialist", "Satış Uzmanı": "Sales Specialist" }
/** Türkçe unvanın İngilizcesi; bilinmiyorsa "" */
export const roleEn = (tr) => EN[tr] ?? ""

const FIRM = { "Hakan Soylu": "TYDZ", "Rıza Dinç": "TYDZ", "Tuna Erdoğan": "TYEN", "Okan Tezel": "TYEN", "Ferit Gökçe": "TYEN", "Barış Taşkın": "TYLJ", "Levent Baykal": "TYLJ", "Berk Aydıner": "TYLJ", "Mert Aksoy": "TYLJ", "Umut Keskin": "TYYK", "Volkan Seren": "TYYK", "Sinem Varol": "TYYK", "Nehir Sağlam": "TYYK", "Elvan Gür": "TYYK", "Oğuz Yaman": "TYIZ", "Aslı Tuncer": "TYIZ", "Tülin Erez": "TYIZ", "Begüm Ateş": "TYIZ" }
const HOLD = ["Yönetim", "Finans", "Hukuk", "İnsan Kaynakları"]
const firmOf = (p) => FIRM[p.name] ?? (HOLD.includes(p.dept) ? "TYHL" : p.dept === "Bayi Ağı" || p.dept === "Operasyon" ? "TYBO" : "TYTC")

// Hikâyeler: hepsi kayıtta durur, ekranlar ve TYRO bunları hesaplayıp bulur
const NO_PHONE = ["Kaan Özdemir", "Nehir Sağlam", "Eren Yavuz", "Naz Güven"]
const NO_SEAL = ["Sıla Baran", "Ilgın Şen", "Lara Yalın"]
const OLD_ROLE = { "Derya Çelik": "Satış Destek Uzmanı", "Begüm Ateş": "Kurumsal Satış Uzmanı", "Arda Tekin": "Yazılım Geliştirici", "Levent Baykal": "Depo Şefi", "Poyraz Eren": "Bayi Geliştirme Uzmanı", "Figen Aksu": "Üretim Planlama Uzmanı" }
const PINNED = ["Ömer Gümüş", "Zeynep Acar", "Melis Sarıçam", "Hande Sezer", "Doruk Ayan", "Esra Koçak", "Cansu Bilgin", "Kaya Deren", "Selma Öz"]
const DARK_LOST = ["Ömer Gümüş", "Gizem Tunç", "Sarp Ünal", "Tamer Olgun", "Mete Aslan"]
const special = new Set([ME.name, ...NO_PHONE, ...NO_SEAL, ...Object.keys(OLD_ROLE)])
const BEHIND = new Map(rng("sign:geride").shuffle(PEOPLE.filter((p) => !special.has(p.name) && p.name !== "Yiğit Kaplan" && !PINNED.includes(p.name))).slice(0, 14).map((p, i) => [p.name, i < 11 ? 13 : 12]))

/** Mühürde donan alanlar: içerik bunların hepsini taşır, fark bunlardan hesaplanır */
export const FIELD_KEYS = ["name", "role", "roleEn", "companyId", "officeId", "mail", "phone", "ext", "linkedin", "photo"]
export const DESIGN_KEYS = ["palette", "signature", "card", "paper", "art", "seed", "lang", "hidden", "order", "darkSafe", "banner"]
export const ORDER0 = ["role", "company", "phone", "office", "mail", "web", "linkedin", "address"]

function seed(p) {
  const r = rng(`sign:${p.id}`), companyId = firmOf(p)
  const home = { TYHL: "maslak", TYTC: "maslak", TYLJ: "korfez" }[companyId]
  const office = OFFICES.find((o) => o.city === p.city && (!home || o.id === home)) ?? OFFICES.find((o) => o.city === p.city) ?? OFFICES[0]
  const fields = { name: p.name, role: p.role, roleEn: p.roleEn ?? roleEn(p.role), companyId, officeId: office.id, mail: p.mail, phone: NO_PHONE.includes(p.name) ? "" : p.phone, ext: String(r.int(11, 98) * 10 + r.int(1, 9)), linkedin: `linkedin.example/in/${slug(p.name)}`, photo: p.photo ? "world" : "" }
  const design = { palette: null, signature: null, card: null, paper: "mat", art: null, seed: slug(p.name), lang: "tr", hidden: [], order: ORDER0, darkSafe: !DARK_LOST.includes(p.name), banner: PINNED.includes(p.name) ? "on-siparis" : "auto" }
  return { id: p.id, person: p, slug: slug(p.name), fields, design, seals: seals(p, r, fields, design) }
}
/** was: o mühürde bugünkünden farklı olan alanlar (içerik = bugünkü kayıt + was) */
function seals(p, r) {
  if (NO_SEAL.includes(p.name)) return []
  const by = p.name
  if (p.id === ME.id) return [
    { no: 1, brandNo: 11, at: W(610), by, reason: "İlk mühür", was: { role: "Satış Uzmanı", roleEn: "Sales Specialist", palette: "bogaz", signature: "fisilti", card: "kolofon", art: "dalga", banner: "auto" } },
    { no: 2, brandNo: 12, at: W(236), by, reason: "Yeni unvan", was: { palette: "bogaz", signature: "fisilti", card: "kolofon", art: "dalga", banner: "auto" } },
    { no: 3, brandNo: 12, at: W(180), by, reason: "Künye denemesi", was: { palette: "bogaz", signature: "kunye", card: "kolofon", art: "topografya", banner: "auto" } },
    { no: 4, brandNo: 13, at: W(118), by, reason: "Palet ailesi", was: { palette: "cini", signature: "kunye", card: "pencere", art: "cini", banner: "auto" } },
    { no: 5, brandNo: 14, at: W(21), by, reason: "Yeni işaretler", was: { signature: "pasaport", banner: "auto" } },
    { no: 6, brandNo: 14, at: W(16), by, reason: "Ön sipariş afişi", was: {} },
  ]
  const brandNo = BEHIND.get(p.name) ?? 14, old = OLD_ROLE[p.name], n = r.int(1, 4)
  const last = brandNo === 14 ? Math.min(22, Math.floor(22 * (1 - r() ** 2.1)) + 1) : brandNo === 13 ? r.int(40, 118) : r.int(130, 236)
  const list = Array.from({ length: n }, (_, i) => { const back = n - 1 - i, d = last + back * r.int(46, 90); return { no: i + 1, brandNo: back ? Math.max(11, brandNo - back) : brandNo, at: W(d), by, reason: i ? (back ? r.pick(["Yeni telefon", "Palet ailesi", "Ofis değişikliği"]) : "Marka mührü") : "İlk mühür", was: back ? { palette: r.pick(["bogaz", "cini", "gece", "kestane"]), signature: r.pick(["kunye", "fisilti", "cizgi"]) } : {} } })
  if (old) list.forEach((s) => { s.was = { ...s.was, role: old, roleEn: roleEn(old) } })
  return list
}
export const SEEDS = new Map(PEOPLE.map((p) => [p.id, seed(p)]))
export const bySlug = new Map([...SEEDS.values()].map((s) => [s.slug, s.id]))

// Unvan değişikliği talepleri: onaylayan kişinin yöneticisidir
const R = (name, to, days, note) => { const s = [...SEEDS.values()].find((x) => x.fields.name === name); return { id: `t-${s.id}`, personId: s.id, field: "role", from: s.fields.role, to, by: name, approver: s.person.boss, at: W(days), state: "pending", note } }
export const REQUESTS0 = Object.fromEntries([R("Zeynep Acar", "Kıdemli Kurumsal Satış Uzmanı", 3), R("Onur Polat", "Kanal Satış Yöneticisi", 1), R("Cansu Bilgin", "Dijital Pazarlama Yöneticisi", 6), R("Cem Sönmez", "Kıdemli BT Destek Uzmanı", 4), R("Seda Önal", "Kıdemli Tedarik Planlama Uzmanı", 9)].map((x) => [x.id, x]))

// İmza afişleri. target boşsa herkes; priority büyük olan kazanır
const C = (id, title, titleEn, cta, ctaEn, from, to, o = {}) => ({ id, title, titleEn, cta, ctaEn, url: `https://tyro.example/${id}`, start: D(from), end: D(to), target: { companies: [], depts: [] }, priority: 1, layout: "sol", palette: "muhur", art: "demet", seed: id, owner: "Yiğit Kaplan", draft: false, ...o })
export const CAMPAIGNS0 = Object.fromEntries([
  C("acik-kapi", "Fabrikanın kapısı açık", "Our doors are open", "Gezi planla", "Plan a visit", -140, -126, { target: { companies: ["TYBO", "TYYK"], depts: [] }, palette: "lale", art: "murekkep", layout: "orta", owner: "Kaya Deren" }),
  C("kartela", "Yeni renk kartelası", "The new colour book", "Renklere bak", "See the colours", -112, -77, { palette: "lale", art: "dalga", owner: "Yiğit Kaplan" }),
  C("bayi-bulusmasi", "Bayi buluşmasında görüşelim", "Meet us at the dealer day", "Yerini ayır", "Save a seat", -70, -49, { target: { companies: [], depts: ["Bayi Ağı", "Satış"] }, priority: 2, palette: "zeytin", art: "halka", layout: "serit", owner: "Kaya Deren" }),
  C("kariyer", "Ekibe yeni ışık arıyoruz", "We are hiring", "Rollere bak", "See open roles", -46, -26, { target: { companies: ["TYTC", "TYHL"], depts: [] }, palette: "gece", art: "takimyildiz", owner: "Gülce Mert" }),
  C("on-siparis", "Ön sipariş haftası", "Pre-order week", "Siparişini ver", "Order now", -23, -2, { palette: "safran", art: "demet", owner: "Emre Şahin" }),
  C("satis-gunu", "Satışta yapay zekâ günü", "The AI in sales day", "Yerini ayır", "Save a seat", -9, 12, { palette: "muhur", art: "demet", owner: "Cansu Bilgin" }),
  C("on-yil", "Su yalıtımında on yıl güvence", "Ten years of dry walls", "Belgeyi al", "Get the paper", -5, 9, { target: { companies: ["TYYK", "TYIZ", "TYBO"], depts: [] }, priority: 2, palette: "bogaz", art: "dalga", layout: "orta", owner: "Selma Öz" }),
  C("proje-fiyat", "Proje fiyatları açıldı", "Project pricing is open", "Teklif iste", "Get a quote", 6, 27, { target: { companies: [], depts: ["Satış", "Bayi Ağı"] }, priority: 2, palette: "kestane", art: "dokuma", layout: "serit", owner: "Emre Şahin" }),
  C("anket", "Bizi iki dakikada anlat", "Two minutes for us", "Başla", "Start", 20, 41, { palette: "cini", art: "cini", layout: "orta", owner: "Pınar Ilgaz" }),
  C("fuar", "Fuarda 7 numaralı salon", "Find us in hall 7", "Randevu al", "Book a time", 46, 60, { palette: "gece", art: "takimyildiz", draft: true, owner: "Kaya Deren" }),
].map((c) => [c.id, c]))

/** Basılı kartlar: Ömer'inki bir önceki mühürden kaldı */
export const PRINTS0 = new Map([...SEEDS.values()].filter((s) => s.seals.length).map((s) => {
  const r = rng(`baski:${s.id}`), me = s.id === ME.id, seal = me ? s.seals[3] : s.seals[Math.max(0, s.seals.length - 1 - (r.chance(0.35) ? 1 : 0))], qty = me ? 250 : r.pick([100, 200, 250])
  return [s.id, { at: seal.at, sealNo: seal.no, brandNo: seal.brandNo, qty, used: me ? 132 : Math.round(qty * r.between(0.15, 0.92)), paper: r.pick(["mat", "kabartma", "yaldiz"]) }]
}))
export const seedOf = (id) => SEEDS.get(id) ?? SEEDS.get(ME.id)
export const portraitHue = (name) => hash(name) % 5
