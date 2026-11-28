/**
 * Uyarıların ANLIK GÖRÜNTÜSÜ ve "gördüm" işaretleri.
 *
 * ⚠️ **PENCERE AĞ BEKLEMEZ.** Uyarının verisi Sabit Giderler'in fiş
 * taramasından geliyor ve o tarama ölçülmüş olarak ~2-4 sn sürüyor. Pencere
 * o sonucu beklemiş olsaydı kullanıcı girişten saniyeler SONRA, çoktan
 * çalışmaya başlamışken bir modalla kesilirdi. Onun yerine:
 *
 *   • Pencere kararı SENKRON verilir — tek `getItem` + `JSON.parse`
 *     (`WhatsNewDialog`in kararıyla aynı tik).
 *   • Motor arka planda taramayı yapar ve anlık görüntüyü BİR SONRAKİ
 *     açılış için tazeler.
 *
 * Bedeli açık ve kabul edilmiş: bir uyarı ilk kez oluştuğunda pencere o
 * açılışta DEĞİL, bir sonrakinde çıkar. İlk oturumda uyarı hiç gösterilmez
 * (elde anlık görüntü yok) — o boşluğu rozet ve sayfa kapatır.
 *
 * ⚠️ **KAPSAM BU TARAYICI.** Kullanıcı başına sunucuda tutulacak bir yer
 * yok: uygulama tamamen istemci tarafı ve tercih verisini ilk kez uzağa
 * taşımak, bir uyarı penceresi için ödenecek bedel değil. Sonucu: iki
 * cihazdan giren kişi uyarıyı iki kez görür. Bilinçli sınır.
 */
const SNAPSHOT_KEY = "tyrotrade-alerts-v1"

/**
 * ⚠️ **ŞEKİL SÜRÜMÜ — ESKİ ÖZET OKUNMAZ, ATILIR.** Anahtar aynı kalıyor
 * (ikinci bir depolama kaydı açmaya değmez) ama `v` uymayan özet YOK
 * sayılır. Sebebi ölçüldü: v1 kayıtları `plannedUsd` taşımıyor ve uyarı
 * cümlesi plan olmadan kurulunca ARİTMETİĞİ TUTMUYOR ("bütçe 16.150,
 * gerçekleşen 12.000 — aşım 2.682"). Yanlış toplayan bir cümleyi 6 saat
 * boyunca göstermektense o açılışta hiç göstermemek doğru: motor zaten
 * arka planda tazesini yazıyor.
 */
const SNAPSHOT_VERSION = 3

/**
 * ⚠️ **ÖZET SAHİBİNE BAĞLIDIR.** Aynı tarayıcıda ikinci bir kullanıcı
 * oturum açtığında (destek turu, ortak makine) birincinin uyarıları
 * onunkiymiş gibi görünürdü — üstelik o uyarılar KENDİ yetkisi olmayan
 * maliyet merkezlerinin adını taşıyor. Sahip, oturum adresinin kısa bir
 * karması olarak yazılır; adresin kendisi depoya YAZILMAZ.
 */
export function ownerHash(identity) {
  let h = 5381
  const s = String(identity || "")
  for (let i = 0; i < s.length; i += 1) h = ((h << 5) + h + s.charCodeAt(i)) | 0
  return (h >>> 0).toString(36)
}
const SEEN_KEY = "tyrotrade-alerts-seen-v1"

/**
 * Motorun "bu SAYFA YÜKLEMESİNDE bir kez koştum" bayrağı.
 *
 * ⚠️ **SESSIONSTORAGE'DAN MODÜL DEĞİŞKENİNE TAŞINDI** (2026-09-18, sahada:
 * *"her girişte hesaplansın işte"*). `sessionStorage` sayfa yenilemesini
 * AŞIYOR, yani aynı sekmede F5'e basmak hesabı koşturmuyordu — bildirilen
 * olayda kullanıcı hard refresh yaptı ve zil yine eski rakamda kaldı.
 * Modül değişkeni sayfa yüklemesiyle birlikte doğup ölüyor: yenileme
 * hesaplatıyor, StrictMode'un çift mount'u ise hâlâ tek tarama üretiyor.
 *
 * ⚠️ **TANIM BURADA, ÇÜNKÜ İKİ YER OKUYOR/SİLİYOR.** Motor yazıyor,
 * `useSignOut` siliyor.
 */
let ranThisLoad = false

/** Bu sayfa yüklemesinde tarama başlatıldı mı? */
export function hasAlertsRunThisLoad() {
  return ranThisLoad
}

/** İşaretle — ⚠️ İSTEKTEN ÖNCE çağrılır (StrictMode çift mount'u). */
export function markAlertsRunThisLoad() {
  ranThisLoad = true
}

/**
 * ⚠️ **TUR TAMAMLANMADIYSA BAYRAK KALMAZ.** Bayrak istekten ÖNCE yazılıyor
 * (StrictMode'un çift mount'u iki tarama başlatmasın diye) ama bu, yarıda
 * kalan bir turdan sonra sekmenin ÖLÜ kalması demekti: sahada ölçüldü —
 * kullanıcı giriş yaptı, hesap bitmeden çıktı, aynı sekmede tekrar girdi
 * ve motor bir daha hiç denemedi. Özet hiç yazılmadığı için pencere de
 * hiç çıkmadı ("Bildirimler" sayfası "ilk hesap birazdan" diyordu).
 */
export function clearAlertsRanFlag() {
  ranThisLoad = false
}

/** Anlık görüntü şekli: `{ at, period, ruleId, items: [...] }`. */
export function readAlertSnapshot(owner) {
  if (typeof window === "undefined") return null
  try {
    const raw = window.localStorage.getItem(SNAPSHOT_KEY)
    if (!raw) return null
    const snap = JSON.parse(raw)
    if (!snap || !Array.isArray(snap.items)) return null
    if (snap.v !== SNAPSHOT_VERSION) return null
    // Sahip uyuşmuyorsa özet YOK sayılır (silinmez: asıl sahibi geri
    // döndüğünde kendi özetini bulsun).
    if (owner && snap.owner && snap.owner !== owner) return null
    return snap
  } catch {
    return null
  }
}

export function writeAlertSnapshot(snapshot) {
  if (typeof window === "undefined") return
  try {
    // ⚠️ Sürümü ÇAĞIRAN değil DEPO damgalar: iki yerde yazılsaydı biri
    // güncellenmediğinde okuma tarafı kendi yazdığını reddederdi.
    window.localStorage.setItem(SNAPSHOT_KEY, JSON.stringify({ ...snapshot, v: SNAPSHOT_VERSION }))
    // Aynı sekmedeki rozet `storage` olayını GÖRMEZ (o yalnız başka
    // sekmeleri haberdar eder) — uygulama içi olay şart.
    window.dispatchEvent(new Event("tyrotrade:alerts"))
  } catch {
    // Depolama kapalı: uyarı yalnız o oturumda görünmez. Kullanıcıya
    // "uyarın kaydedilemedi" demek, hiç istemediği bir konuda ikinci bir
    // uyarı olurdu.
  }
}

export function snapshotIsStale(snapshot, staleAfterMs, nowMs) {
  if (!snapshot?.at) return true
  const at = Date.parse(snapshot.at)
  return !Number.isFinite(at) || nowMs - at > staleAfterMs
}

/**
 * ⚠️ **PARMAK İZİ DURUMUN KİMLİĞİDİR, OLAYIN DEĞİL.**
 *
 * `<kural>|<merkez>|<YYYY-AA>|s<kademe>` — bir bütçe aşımı ay boyunca
 * SÜRER. Her girişte aynı aşımı pencereyle göstermek, kullanıcıya pencereyi
 * refleksle kapatmayı öğretir ve bir sonraki GERÇEK haber de o refleksle
 * kaçar. İz aynı kaldığı sürece bir kez gösterilir.
 *
 * Kademe, aşımın DERİNLEŞMESİ yeniden haber olsun diye var: 12 bin dolarlık
 * aşım 60 bine çıktığında iz değişir ve pencere bir kez daha açılır. Kuşak
 * sınırları kabadır (10/50/250 bin USD) — kuruş oynamaları yeniden
 * kesintiye yol açmasın.
 */
export function severityTier(absUsd) {
  const v = Math.abs(absUsd || 0)
  if (v < 10_000) return 0
  if (v < 50_000) return 1
  if (v < 250_000) return 2
  return 3
}

export function fingerprint(ruleId, key, period, tier) {
  return `${ruleId}|${key}|${period}|s${tier}`
}

export function readSeen() {
  if (typeof window === "undefined") return new Set()
  try {
    const raw = window.localStorage.getItem(SEEN_KEY)
    const list = raw ? JSON.parse(raw) : []
    return new Set(Array.isArray(list) ? list : [])
  } catch {
    return new Set()
  }
}

/**
 * ⚠️ **LİSTE BUDANIR.** Her ay yeni parmak izleri ekleniyor ve budanmayan
 * bir liste localStorage'da sınırsız büyürdü. Son 200 iz saklanır — 22
 * kişinin en fazla 4 merkezi var, yani tipik bir kullanıcıda aylık 1-4 iz;
 * 200 iz yıllarca yeter ve budama yalnız patolojik durumda devreye girer.
 */
const MAX_SEEN = 200

export function markSeen(prints) {
  if (typeof window === "undefined" || !prints?.length) return
  try {
    const merged = [...readSeen(), ...prints]
    const kept = merged.slice(Math.max(0, merged.length - MAX_SEEN))
    window.localStorage.setItem(SEEN_KEY, JSON.stringify(kept))
    window.dispatchEvent(new Event("tyrotrade:alerts"))
  } catch {
    /* depolama kapalı — pencere bir kez daha çıkar, veri kaybı yok */
  }
}

/**
 * Toplam aşım — **Σ TEK TANIMLIDIR.**
 *
 * ⚠️ Her iki yüzey de bunu ÖZETİN TAMAMI üzerinden çağırır, görünen dilim
 * üzerinden ASLA. İki yerde ayrı yazılsaydı pencere 61.320, sayfa 98.000
 * derdi — aynı etiket, aynı dönem, iki rakam.
 *
 * ⚠️ Bu rakam Sabit Giderler'in Fark KPI'ının RAKİBİ DEĞİL: orası TÜM
 * merkezleri toplar (bütçesinin altında kalanlar dahil) ve genelde
 * pozitiftir. Adı bu yüzden "toplam aşım" ve ekranda altyazısıyla
 * ("aşan merkezlerin toplamı") basılır.
 */
export function sumOverrun(items) {
  if (!items?.length) return 0
  let n = 0
  for (const it of items) n += it.overrunUsd || 0
  return n
}

/** Anlık görüntüdeki, HENÜZ GÖRÜLMEMİŞ kayıtlar. */
export function unseenItems(snapshot) {
  if (!snapshot?.items?.length) return []
  const seen = readSeen()
  return snapshot.items.filter((it) => !seen.has(it.fingerprint))
}
