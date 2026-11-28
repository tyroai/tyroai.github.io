import { STATUS } from "./graph"
// Takvim günü metinden (UTC kayması yok); Ekibim de aynı ayrıştırıcıyı kullanır.
import { parseIsoDate } from "./isoDate"
import { startOfDay } from "./leaveDays"

/**
 * ═══════════════════════════════════════════════════════════════════════
 *  TEBRİKLER — doğum günleri ve aramıza yeni katılanlar
 * ═══════════════════════════════════════════════════════════════════════
 *
 * Özelliğin tamamı tek kelimeyle greplenir:
 *     grep -rin "celebration" src/
 *
 * Parçalar: bu dosya (sorgu + türetme) · `hooks/useCelebrations.js` (çekme,
 * önbellek) · `features/feed/FeedRail` (çizim).
 *
 * ── KAYNAK ─────────────────────────────────────────────────────────────
 * İK'nın F&O çalışan görünümü, görevli üzerinden (`api/lib/selfServiceCelebrations.js`):
 * yurt içi + aktif + kurumsal maili olanlar. Görünümün adı ve sorgu sunucuda.
 *
 * ⚠️ **HERKESİN YETKİSİ OLMAYABİLİR — ÖLÇÜLDÜ** (2026-09-22). Yetki
 * verilmeden önce rastgele 6 çalışanın kimliğiyle denendi, 6sı da
 * reddedildi (403, ya da F&O tarafından "You do not have permission to
 * execute TRYHcmEmploymentDetailDomesticActiveView"); 523 çalışanın 75inin
 * o ortamda hiç kullanıcı kaydı yok. Yetki sonradan açıldı ama KİME açıldığı
 * uygulama tarafından bilinemez. Bu yüzden reddedilen kullanıcıda kart
 * ÇÖKMEZ: `denied` döner ve çağıran postadan türetilen eski listeye düşer.
 *
 * ── GİZLİLİK ───────────────────────────────────────────────────────────
 * ⚠️ **DOĞUM YILI EKRANA ÇIKMAZ.** Sorgu tarihi tam getiriyor (OData bir
 * tarihin parçasını projekte edemiyor) ama türetme yalnız GÜN ve AY taşıyor.
 * Yaş, bu kartın sormadığı bir soru.
 *
 * ⚠️ **DİSKE YAZILMAZ.** Başkalarının doğum tarihi, maili ve ünvanı PIIdır;
 * önbellek yalnız bellekte ve çıkışta düşüyor (posta/takvim panellerinin
 * kuralının aynısı).
 */

/** Doğum günü penceresi: bugün + bu kadar gün. Ölçüldü: 14 günde 25 kişi. */
export const BIRTHDAY_DAYS = 14
/**
 * ⚠️ **"ARAMIZA YENİ KATILANLAR" BU DOSYADAN OKUNMUYOR — BİLİNÇLİ.**
 * Sahada bildirildi (2026-09-22): *"aramıza yeni katılanları mailden
 * okuyorduk, daha hızlıydı, onu neden bozdun"*. Haklı: o liste İK'nın
 * KARŞILAMA DUYURUSUNDAN türüyor ve o gönderiler akış için ZATEN yüklü —
 * yani bedava ve anında, üstelik satıra basınca duyurunun kendisi açılıyor.
 * İK kütüğünden okumak aynı listeyi ~2 saniyeye çıkarıyordu.
 *
 * Doğum günü ve yıl dönümünde durum TERS: onların duyurusu yok, tek kaynak
 * kütük. Yani her kart kendi EN HIZLI ve EN DOĞRU kaynağına bağlı
 * (`FeedPeople` ↔ `CelebrationPeople`).
 */
/**
 * İş yıl dönümü penceresi. Ölçüldü (2026-09-22): 14 günde 14 kişi, 7 günde
 * yalnız 1 — doğum günüyle aynı pencere, çünkü ikisi de aynı soruyu soruyor
 * ("bu iki hafta kimi tebrik edeceğiz").
 */
export const ANNIVERSARY_DAYS = 14
/**
 * Türetme penceresine eklenen PAY.
 *
 * ⚠️ **ÖNBELLEK OLMADAN GEREKSİZ, ONUNLA ŞART.** Kayıt 12 saate kadar bayat
 * olabiliyor ve pencere her gün bir gün İLERİ kayıyor: dün 15 gün uzakta
 * olan bir doğum günü bugün 14 gün uzakta, yani GÖSTERİLMESİ gerekiyor ama
 * dünkü kayıtta YOK. Pay olmadan pencerenin son günü güvenilmez olurdu.
 * Kayda 14+2 gün girer, ekrana 14 gün çıkar (`narrowToToday`).
 */
export const WINDOW_SLACK_DAYS = 2

/**
 * ERP adları TÜMÜ BÜYÜK geliyor ("HALİL İBRAHİM ÜLKEBAŞ"). Bir tebrik
 * satırında bağırmak istemiyoruz.
 *
 * ⚠️ **KÜÇÜLTME TÜRKÇE KURALIYLA** ve ekranın diliyle DEĞİL: bunlar Türkçe
 * adlar, İngilizce arayüzde de öyle yazılır.
 */
export function titleCaseName(raw) {
  return String(raw ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => {
      const lower = w.toLocaleLowerCase("tr")
      return lower.charAt(0).toLocaleUpperCase("tr") + lower.slice(1)
    })
    .join(" ")
}

function daysBetween(from, to) {
  return Math.round((to - from) / 86400000)
}

/**
 * Bir doğum tarihinin BUGÜNDEN SONRAKİ ilk yıldönümü.
 *
 * ⚠️ **29 ŞUBAT 1 MARTA DÜŞER.** Artık olmayan bir yılda `new Date(y, 1, 29)`
 * sessizce 1 Marta taşıyor; burada AÇIKÇA yazılıyor ki okuyan kararı görsün.
 */
function nextAnniversary(today, part) {
  for (const year of [today.getFullYear(), today.getFullYear() + 1]) {
    const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
    const feb29 = part.m === 2 && part.d === 29 && !leap
    const when = new Date(year, (feb29 ? 3 : part.m) - 1, feb29 ? 1 : part.d)
    if (when >= today) return when
  }
  return null
}

/**
 * Ham satırlardan ÜÇ liste.
 *
 * ⚠️ **KIDEM TARİHİ 530 SATIRIN 369UNDA DOLU** (ölçüldü 2026-09-22). Yani
 * "aramıza yeni katılanlar" listesi eksik olabilir ve bu bir HATA DEĞİL,
 * verinin hâli; boş tarihli satır sessizce atlanır.
 *
 * ⚠️ **AYNI KIDEM TARİHİ İKİ LİSTEYİ BESLİYOR VE AYIRAN ŞEY DOLAN YIL.**
 * `years >= 1` → yıl dönümü, `years === 0` → İŞE YENİ BAŞLAYAN. İkisi
 * ayrı liste, çünkü cümleleri ayrı ("15. yıl" ile "bugün başladı") ve
 * ikisini tek listede taşımak, çağıranın her satırda yılı sorgulaması
 * demekti.
 */
export function deriveCelebrations(rows, now = Date.now()) {
  const today = startOfDay(now)
  const birthdays = []
  const anniversaries = []
  const joiners = []
  for (const row of rows) {
    const name = titleCaseName(row.name)
    if (!name) continue
    const person = {
      key: String(row.mail || name).toLowerCase(),
      name,
      mail: row.mail || null,
      title: row.title || null,
    }
    const birth = parseIsoDate(row.birth)
    if (birth) {
      const when = nextAnniversary(today, birth)
      const inDays = when ? daysBetween(today, when) : null
      // ⚠️ YIL TAŞINMAZ — yalnız gün ve ay.
      if (inDays !== null && inDays <= BIRTHDAY_DAYS + WINDOW_SLACK_DAYS) {
        birthdays.push({ ...person, inDays, month: birth.m, day: birth.d })
      }
    }
    const since = parseIsoDate(row.since)
    if (since) {
      // ⚠️ `since.y < bugünün yılı` YETMEZ: 12 Ocak 2026'da başlayan biri
      // 2026'nın aralığında "1. yılını doldurdu" sayılırdı. Ölçüt DOLAN
      // yıl sayısı, yani yıl dönümünün kendisi geçmişte kalan bir tarihten
      // hesaplanır ve en az 1 olmalı.
      const when = nextAnniversary(today, since)
      const inDays = when ? daysBetween(today, when) : null
      const years = when ? when.getFullYear() - since.y : 0
      // ⚠️ `years` DEĞİL `startYear` saklanır: kayıt yıl dönümecini aşarsa
      // (31 Aralık'ta yazılıp 1 Ocak'ta okunursa) donmuş bir "15. yıl"
      // yanlış olurdu. Kaçıncı yıl olduğu okurken hesaplanır — ve YENİ
      // BAŞLAYANI yıl dönümünden ayıran şey de o hesap.
      const entry = { ...person, inDays, years, startYear: since.y, month: since.m, day: since.d }
      if (inDays !== null && inDays <= ANNIVERSARY_DAYS + WINDOW_SLACK_DAYS) {
        if (years >= 1) anniversaries.push(entry)
        else if (years === 0) joiners.push(entry)
      }
    }
  }
  birthdays.sort((a, b) => a.inDays - b.inDays || a.name.localeCompare(b.name, "tr"))
  // ⚠️ Eşit günde KIDEMLİ ÖNCE: aynı gün 2. ve 15. yılını dolduran iki kişi
  // varsa, listenin başındaki haber 15. yıldır.
  anniversaries.sort(
    (a, b) => a.inDays - b.inDays || b.years - a.years || a.name.localeCompare(b.name, "tr"),
  )
  joiners.sort((a, b) => a.inDays - b.inDays || a.name.localeCompare(b.name, "tr"))
  return { birthdays, anniversaries, joiners }
}

/**
 * Kayıttan ya da ağdan gelen listeyi BUGÜNE göre yeniden hesaplar.
 *
 * ⚠️ **TEK KAPI.** Taze veri de kayıtlı veri de buradan geçer; iki ayrı yol
 * yazmak, 12 saat önce yazılmış bir kaydın "3 gün sonra" demeye devam etmesi
 * demekti. `inDays` ve `years` HER OKUMADA yeniden hesaplanır, pencereyi
 * geçenler düşer, sıra yeniden kurulur.
 */
export function narrowToToday(data, now = Date.now()) {
  const today = startOfDay(now)
  const fix = (list, days) =>
    (list ?? [])
      .map((p) => {
        const when = nextAnniversary(today, { m: p.month, d: p.day })
        const inDays = when ? daysBetween(today, when) : null
        const years = p.startYear && when ? when.getFullYear() - p.startYear : p.years
        return { ...p, inDays, years }
      })
      .filter((p) => p.inDays !== null && p.inDays <= days)
      .sort(
        (a, b) =>
          a.inDays - b.inDays ||
          (b.years ?? 0) - (a.years ?? 0) ||
          a.name.localeCompare(b.name, "tr"),
      )
  return {
    ...data,
    birthdays: fix(data.birthdays, BIRTHDAY_DAYS),
    anniversaries: fix(data.anniversaries, ANNIVERSARY_DAYS),
    /* Sorgunun penceresiyle AYNI (iki hafta) — ekrana çıkan yalnız
       `inDays === 0`, yani BUGÜN başlayan; seçim ÇAĞIRANIN.

       ⚠️ **BURADA YILI YENİDEN SINAMAYA GEREK YOK, VE BU ÖLÇÜLDÜ.** Akla
       ilk gelen koruma "kayıt bayatladıysa kişi artık yıl dönümü olmuştur,
       `years === 0` diye süz" — ama o dal ASLA koşmuyor: kayıt en fazla 12
       saat yaşıyor, yani arada en çok BİR gece yarısı geçiyor ve o gece
       yarısında kişinin `inDays`i 0'dan 364'e atlıyor, yani zaten bir üst
       satırdaki pencere süzgecine takılıyor. Yazılsaydı hiç koşmayan bir
       koruma olurdu (mutasyonla denendi: süzgeci kaldırmak tek bir sınama
       bile düşürmüyor). İki liste AYRIK, ve ayrımı `deriveCelebrations`
       yapıyor. */
    joiners: fix(data.joiners, ANNIVERSARY_DAYS),
  }
}

/**
 * Tebrik listesi GÖREVLİDEN (`hrService` › `readCelebrationsService`, ADR 0014): İK'nın çalışan
 * görünümünü görevli okur, doğum yılını sunucuda siler; tarayıcı ERP'ye gitmez (görünümün adı ve
 * ortam adresi pakette yok). Dönen şekil `{ status, birthdays, anniversaries, joiners }`; ASLA
 * fırlatmaz. Görevli yoksa ya da okuyamadıysa `error`/`denied`: çağıran postadan türetilen eski
 * listeye düşer.
 */
export async function fetchCelebrations(now = Date.now()) {
  // Tembel: görevli istemcisi Anasayfa'nın ilk paketine girmesin.
  try {
    const { readCelebrationsService } = await import("@/lib/hrService")
    const rows = await readCelebrationsService()
    if (!rows) return { status: STATUS.error }
    // Aynı kişi doğum günü ve yıl dönümü sorgusundan gelebilir: adresle birleştirilir.
    const merged = new Map()
    for (const row of rows) {
      const mail = String(row.mail ?? "").toLowerCase()
      if (!mail.endsWith("@tyrotech.example")) continue
      merged.set(mail, { ...(merged.get(mail) ?? {}), ...row })
    }
    return { status: STATUS.ready, ...deriveCelebrations([...merged.values()], now) }
  } catch (err) {
    return { status: err?.kind === "denied" ? STATUS.denied : STATUS.error }
  }
}
