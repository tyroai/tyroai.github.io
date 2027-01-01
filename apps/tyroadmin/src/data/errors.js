// Kurgusal hata geçmişi: her hata günlük dille anlatılır, geçtiği anlar o uygulamanın gerçek oturumlarından seçilir (kim, ne zaman tutarlıdır).
// Hata: { id, app, title, what, page, steps, tech, state, owner, hits: [{ at, who, device, browser }] } (yeniden eskiye)
import { rng } from "@tyro/ui/lib/rng.js"
import { datasetId } from "@tyro/world/datasets.js"
import { DAYS, NOW, SPAN } from "./clock.js"
import { SESSIONS } from "./sessions.js"

/** Hatayla ilgilenebilenler: BT birimi */
export const CREW = ["k24", "k25", "k26", "k27", "k29", "k30", "k31", "k35"]
export const STATES = { yeni: "Yeni", bakiliyor: "Bakılıyor", cozuldu: "Çözüldü" }
/** n: kaç kez · from/to: kaç gün önce başladı, en son ne zaman · who: en çok kaç kişi · phone: yalnız telefonda */
const LIST = [
  { id: "h1", app: "trade", title: "Sefer haritası açılmıyor", what: "Kişi haritaya geçince ekran boş kalıyor. Sayfa yenilenince düzeliyor.", page: "Seferler", steps: ["Seferler sayfası açıldı", "Görünüm haritaya çevrildi", "Harita boş kaldı"], tech: "TypeError: route.at(-1) is undefined · VoyageMap.jsx:212", n: 27, from: 4, to: 0, who: 9, state: "yeni", owner: null },
  { id: "h2", app: "forecast", title: "Excel dosyası yarım iniyor", what: "On bin satırdan uzun tahmin listesi indirilince son sayfalar eksik geliyor.", page: "Ürünler", steps: ["Ürünler listesi açıldı", "Süzgeç kaldırıldı", "Dışa aktar'a basıldı", "Dosya eksik indi"], tech: "RangeError: Invalid array length · export.js:88", n: 12, from: 9, to: 1, who: 5, state: "bakiliyor", owner: "k31" },
  { id: "h3", app: "stock", title: "Sayım telefondan kaydedilmiyor", what: "Depoda sayım yapan kişi kaydete basıyor, kayıt gitmiyor. Bilgisayardan sorun yok.", page: "Sayım", steps: ["Sayım telefondan açıldı", "Adetler yazıldı", "Kaydet'e basıldı", "Bekleme simgesi kapanmadı"], tech: "NetworkError: body exceeds keepalive limit · count.js:54", n: 9, from: 6, to: 1, who: 4, phone: true, state: "bakiliyor", owner: "k30" },
  { id: "h4", app: "project", title: "Görev taşınınca eski yerine dönüyor", what: "İki kişi aynı anda taşıyınca son bırakan kazanmıyor, kart geri gidiyor.", page: "Pano", steps: ["Pano açıldı", "Görev Bitti kolonuna taşındı", "Kart eski yerine döndü"], tech: "Conflict: stale revision 41 < 42 · board.js:131", n: 14, from: 12, to: 2, who: 7, state: "yeni", owner: null },
  { id: "h5", app: "sign", title: "İmza fotoğrafı yan dönüyor", what: "Telefonla çekilen fotoğraf kartvizitte yan duruyor.", page: "Kartvizit", steps: ["Kartvizit açıldı", "Fotoğraf telefondan eklendi", "Fotoğraf yan göründü"], tech: "EXIF orientation 6 ignored · crop.js:37", n: 5, from: 15, to: 3, who: 4, phone: true, state: "bakiliyor", owner: "k30" },
  { id: "h6", app: "franchise", title: "Hakediş toplamı bir an sıfır görünüyor", what: "Ay değişince toplam önce sıfır yazıyor, bir saniye sonra doğrusu geliyor.", page: "Hakediş", steps: ["Hakediş açıldı", "Ay değiştirildi", "Toplam ₺0 göründü"], tech: "Render before settle · payouts.jsx:76", n: 8, from: 18, to: 4, who: 5, state: "yeni", owner: null },
  { id: "h7", app: "ticket", title: "Talep eki açılmıyor", what: "Ekran görüntüsü eklenen talepte resim yerine boş kutu çıkıyordu.", page: "Talepler", steps: ["Talep açıldı", "Eke basıldı", "Boş kutu çıktı"], tech: "404 attachment · files.js:19", n: 19, from: 24, to: 11, who: 8, state: "cozuldu", owner: "k25" },
  { id: "h8", app: "tyro", title: "Uzun sohbette yazı geç geliyor", what: "Yüz iletiden uzun sohbetlerde harfler geriden geliyordu.", page: "Sohbet", steps: ["Eski sohbet açıldı", "Soru yazıldı", "Harfler geç göründü"], tech: "Long task 820 ms · thread.jsx:403", n: 31, from: 29, to: 8, who: 14, state: "cozuldu", owner: "k29" },
  { id: "h9", app: "tyro", title: "Takvim iki kez çiziliyor", what: "Hafta değişince toplantılar üst üste görünüyordu.", page: "Takvim", steps: ["Takvim açıldı", "Sonraki haftaya geçildi", "Toplantılar iki kez çizildi"], tech: "Duplicate key evt-2210 · week.jsx:158", n: 11, from: 27, to: 17, who: 6, state: "cozuldu", owner: "k29" },
  { id: "h10", app: "trade", title: "Kur bilgisi dünden kalıyor", what: "Sabah ilk açılışta bir önceki günün kuru okunuyordu.", page: "Kâr zarar", steps: ["Kâr zarar açıldı", "Kur dünün tarihiyle göründü"], tech: "Stale cache fx@T-1 · rates.js:22", n: 7, from: 22, to: 13, who: 4, state: "cozuldu", owner: "k31" },
  { id: "h11", app: "stock", title: "Depo planı küçük ekranda taşıyor", what: "Dar pencerede raflar kartın dışına çıkıyordu.", page: "Depolar", steps: ["Depolar açıldı", "Pencere daraltıldı", "Raflar taştı"], tech: "ResizeObserver loop · plan.jsx:64", n: 6, from: 20, to: 14, who: 3, state: "cozuldu", owner: "k30" },
]
/** Sayıma girecek oturum; yetmezse sonu uzatılmaz, olan kadar yazılır */
const r = rng(`admin:hata:${datasetId()}`)
export const ERRORS = LIST.map((e) => {
  const a = DAYS[Math.max(0, SPAN - 1 - e.from)].getTime(), b = e.to ? DAYS[SPAN - 1 - e.to].getTime() + 86400000 : NOW
  const pool = SESSIONS.filter((s) => s.app === e.app && s.at >= a && s.at < b && (!e.phone || s.device === "telefon" || s.device === "tablet"))
  const crowd = r.shuffle([...new Set(pool.map((s) => s.who))]).slice(0, e.who), fit = pool.filter((s) => crowd.includes(s.who)), hits = []
  for (let k = 0; k < e.n && fit.length; k++) { const s = k < crowd.length ? fit.find((x) => x.who === crowd[k]) : r.pick(fit), end = s.end ?? NOW; hits.push({ at: Math.round(s.at + (end - s.at) * r.between(0.1, 0.95)), who: s.who, device: s.device, browser: s.browser }) }
  hits.sort((x, y) => y.at - x.at)
  const { n, from, to, who, phone, ...rest } = e
  return { ...rest, hits }
}).filter((e) => e.hits.length)
