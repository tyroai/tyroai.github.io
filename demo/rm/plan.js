// tyroRM demo planı: kaynaktaki anonim test planının (`plan-base.json`: "Kişi 01", "Proje 01"…) yapısı,
// kurgusal BT ekibi ve TYRO projeleriyle. Tarihler bugüne kayar (hafta katı: iş günleri bozulmaz).
import base from "./plan-base.json" with { type: "json" }

const PEOPLE = [
  "Burak Yalçın", "Ece Karaman", "Serkan Aydoğan", "İpek Uslu", "Volkan Demirci", "Aslı Turan", "Kerem Ateş",
  "Nazlı Erdem", "Oğuz Tekin", "Sibel Kurt", "Umut Bayram", "Gamze Akın", "Hakan Sezer", "Duygu Er",
  "Levent Şen", "Merve Güneş", "Okan Yavuz", "Pınar Ilgaz", "Sinan Avcı", "Tuğba Kara", "Uğur Coşkun",
  "Yasemin Koç", "Batuhan Öz", "Ceren Aksu", "Emir Doğan", "Fulya Çetin", "Gökay Uz", "Hande Tan",
  "İlker Sarı", "Zehra Bulut",
]

const PROJECTS = [
  "TYRO ERP Finans Modülü", "Bölge Ofisi ERP Kurulumu", "Depo Yönetimi (WMS) Geçişi", "Satış Portalı v2",
  "Tedarikçi Portalı", "Fatura Otomasyonu", "Ağ Altyapısı Yenileme", "SOC ve Siber Güvenlik İzleme",
  "Yönetim Paneli (Power BI)", "Satış Performans Raporları", "TYRO Asistan Genişletme", "Belge Okuma (AI)",
  "Saha Ziyaret Uygulaması", "İzin ve Masraf Uygulaması", "Müşteri 360 Görünümü", "Bütçe Planlama Modülü",
  "Lojistik Takip Ekranı", "Kalite Kontrol Uygulaması", "Veri Ambarı Modernizasyonu", "Kimlik ve Erişim Yönetimi",
  "Mobil Onay Uygulaması", "Talep Tahmin Modeli", "Sözleşme Yönetimi", "Yedekleme ve Felaket Kurtarma",
  "İK Self Servis Entegrasyonu", "Fiyatlama Motoru", "Ürün Kataloğu Temizliği",
]

const TOPICS = [
  ["Kapanış takvimi", "Ay sonu kapanış adımları ve sorumluları netleştirilecek"],
  ["Lisans yenileme", "Yıllık lisans adetleri kullanımla karşılaştırılıp sipariş verilecek"],
  ["Test ortamı", "UAT ortamı üretim verisinin maskeli kopyasıyla yenilenecek"],
  ["Eğitim planı", "Kullanıcı eğitimleri iki dalgada planlanacak"],
  ["Veri göçü", "Açık siparişlerin aktarım kuralları onaylanacak"],
  ["Güvenlik taraması", "Çeyreklik sızma testi bulguları kapatılacak"],
  ["Rapor talebi", "Satış ekibinin haftalık rapor talebi önceliklendirilecek"],
  ["Entegrasyon", "Banka entegrasyonunda hata kayıtları incelenecek"],
  ["Kaynak ihtiyacı", "Ocak dönemi için ek geliştirici ihtiyacı değerlendirilecek"],
  ["Canlıya geçiş", "Geçiş hafta sonu için iletişim planı hazırlanacak"],
]
const RISKS = [
  ["Kilit uzmanın birden fazla projede aşırı yüklenmesi", "Yük dengeleme ve yedek kişi atanması"],
  ["Veri göçünde kalite sorunları", "Deneme aktarımı ve mutabakat raporu"],
  ["Tedarikçi teslim gecikmesi", "Sözleşmeye ara teslim tarihleri eklenmesi"],
  ["Kullanıcı benimsemesinin düşük kalması", "Eğitim ve kilit kullanıcı ağı"],
  ["Bütçe aşımı", "Aylık maliyet takibi ve kapsam kontrolü"],
]
const OPS = [
  "Haftalık yedek kontrolü", "Kullanıcı yetki gözden geçirmesi", "Sunucu yama takvimi", "Lisans envanteri",
  "Yardım masası kuyruk temizliği", "Rapor yenileme hataları", "Ağ cihazı yedekleri", "Antivirüs uyumluluk raporu",
  "E-posta güvenlik politikası", "Mobil cihaz kayıtları", "Erişim kartı listesi", "Bulut maliyet raporu",
]

const DATE = /^\d{4}-\d{2}-\d{2}$/
const DAY = 86_400_000
const pad = (n) => String(n).padStart(2, "0")
const ymd = (d) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`

/** Planın başlangıcı bugünden ~7 hafta önce olacak şekilde, hafta katı kaydırma. */
function shiftFor(now) {
  const start = Date.parse(`${base.settings.planStart}T00:00:00Z`)
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  const weeks = Math.round((today - 49 * DAY - start) / (7 * DAY))
  return weeks * 7 * DAY
}

function shiftDates(value, delta, skip) {
  if (typeof value === "string") return DATE.test(value) ? ymd(new Date(Date.parse(`${value}T00:00:00Z`) + delta)) : value
  if (Array.isArray(value)) return value.map((v) => shiftDates(v, delta, skip))
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, skip.has(k) ? v : shiftDates(v, delta, skip)]))
  }
  return value
}

const num = (s) => Number(String(s).match(/\d+/)?.[0] ?? 0)

/** Bugüne göre demo planı (`tyrorm` belgesinin `plan` alanı). */
export function demoPlan(now = new Date()) {
  // Resmî tatiller gerçek tarihlerinde kalır; gerisi kayar.
  const plan = shiftDates(structuredClone(base), shiftFor(now), new Set(["holidays"]))
  const person = (s) => String(s ?? "").replace(/Kişi (\d+)/g, (_, n) => PEOPLE[(+n - 1) % PEOPLE.length])
  plan.resources = plan.resources.map((r) => ({ ...r, name: person(r.name) }))
  plan.projects = plan.projects.map((p) => ({ ...p, name: PROJECTS[(num(p.name) - 1) % PROJECTS.length] }))
  plan.actions = plan.actions.map((a) => {
    const [topic, action] = TOPICS[(num(a.topic) - 1) % TOPICS.length]
    return { ...a, topic, action, owner: person(a.owner), follower: person(a.follower) }
  })
  plan.risks = plan.risks.map((r) => {
    const [risk, action] = RISKS[(num(r.risk) - 1) % RISKS.length]
    return { ...r, risk, action, owner: person(r.owner) }
  })
  plan.ops = plan.ops.map((o) => ({ ...o, task: OPS[(num(o.task) - 1) % OPS.length], assignee: person(o.assignee) }))
  return plan
}
