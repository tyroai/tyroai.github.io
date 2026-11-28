import { graphPostNoContent, STATUS } from "@/lib/graph"
import { formatDate } from "@/freight/lib/format"
import { MAIL_SEND_SCOPES, toBase64 } from "@/lib/sendFileMail"
import { alertCenterName, overspentLinks } from "@/lib/fixedCostsLink"

/**
 * Başkasının (paylaşılan) kutusundan göndermenin kapsamı.
 *
 * ⚠️ **`Mail.Send` YETMEZ.** O yalnız KENDİ kutusunu açar; `/users/<adres>/
 * sendMail` çağrısı `Mail.Send.Shared` ister ve Exchange tarafında ayrıca
 * o kutuda "Farklı gönder" (Send As) yetkisi gerekir. İkisinden biri
 * eksikse Graph 403 döner.
 *
 * ⚠️ Kapsam YALNIZ paylaşılan kutuya giderken istenir: her gönderime
 * eklemek, kendi kutusundan yazan kişiye gereksiz bir onay penceresi
 * açardı.
 */
const MAIL_SEND_SHARED_SCOPES = [...MAIL_SEND_SCOPES, "Mail.Send.Shared"]

/**
 * ═══════════════════════════════════════════════════════════════════════
 *  UYARI POSTASI — ekrandaki tabloyu e-postaya taşıyan TEK yer
 * ═══════════════════════════════════════════════════════════════════════
 *
 * Kullanıcının isteği: "uyarı verdiğimiz bildirim için bir de mail atalım."
 * Bu dosya o işin FAZ 0'ıdır: postayı bir İNSAN gönderir, kendi kutusundan,
 * tek tıkla. Otomatik gönderim (faz 1) tarayıcının yapabileceği bir iş
 * DEĞİL ve sebepleri ölçülmüştür — aşağıda yazılı.
 *
 * ⚠️ **NEDEN OTOMATİK DEĞİL — DÖRT SEBEP, DÖRDÜ DE YAPISAL:**
 *
 *   1. Mail.Send bu uygulamada DELEGATED. Posta uygulamadan değil,
 *      o an oturumu açık olan KİŞİNİN kutusundan çıkar. Otomatik gönderim,
 *      "CEO'ya bütçe uyarısı" postasının uygulamayı ilk açan çalışanın
 *      adresinden gitmesi demekti.
 *   2. "Bu uyarıyı gönderdik" defteri localStorage'da ve TARAYICI
 *      BAŞINADIR. Sabit Giderler'i açan 22 kişi × her yeni tarayıcı = aynı
 *      aşım için onlarca kopya.
 *   3. Her kullanıcının uyarı listesi KENDİ maliyet merkezi kapsamıyla
 *      süzülü (scopeRowsByCostCenter). Otomatik gönderen kişiye göre
 *      rakam değişirdi — aynı aya iki farklı rapor.
 *   4. Uyarı ancak biri uygulamayı AÇINCA hesaplanıyor. Kimsenin girmediği
 *      bir günde hiçbir şey gitmez; bir sekmenin açılmasına bağlı olan şey
 *      uyarı sistemi değildir.
 *
 * Üçüncü madde bu postanın KENDİSİNDE de yazılıdır (kapsam notu): okuyan,
 * elindeki tablonun gönderenin yetkisiyle sınırlı olduğunu bilmek zorunda.
 *
 * ⚠️ **RAKAM BURADA YENİDEN HESAPLANMAZ.** Gövde, ekranın okuduğu ANLIK
 * GÖRÜNTÜNÜN (alertsStore) ta kendisini alır. İkinci bir hesap, aynı
 * rakamı yazan bir yüzey daha demekti (bkz. CLAUDE.md "ALTI yüzey aynı
 * kolon kümesini yazar").
 *
 * ── E-POSTA HTML'İNİN KENDİ KURALLARI ──────────────────────────────────
 *
 * ⚠️ **HER STİL SATIR İÇİ.** Gmail style bloğunu atar, Outlook bir kısmını
 * ayrıştırır; sınıf adına dayanan hiçbir şey güvenilir değil. Bu yüzden
 * burada Tailwind YOK, CSS değişkeni YOK — düz hex renkler ve satır içi
 * style öznitelikleri.
 *
 * ⚠️ **TEMA TOKENİ KULLANILMAZ.** Postanın okuyucusu uygulamanın temasını
 * ya da paletini taşımıyor; renkler sabittir. Aynı sebeple marka gradyanı
 * da yok: paletten türeyen bir gradyan her alıcıda başka çıkardı.
 *
 * ⚠️ **HİÇBİR UZAK GÖRSEL YOK.** Posta önizlemesi turunda ölçüldü: uzak
 * görsel klasik okundu-bilgisi sayılıyor ve Outlook varsayılan olarak
 * engelliyor. Logolu bir başlık bandı çoğu kutuda kırık bir kutu olurdu;
 * marka adı METİNdir.
 *
 * ⚠️ **DÜZEN TABLO İLE.** Outlook (Word motoru) flexbox ve grid bilmiyor.
 *
 * ⚠️ **PARA BİRİMİ YÜZEY BAŞINA BİR KEZ** — ekranın kuralının aynısı;
 * burada altyazıda söyleniyor, rakamların başında tekrar etmiyor.
 *
 * ⚠️ **NEGATİFLİK EKSİ İŞARETİYLE, RENK ONU PEKİŞTİRİR** (kural 2). Renk
 * körü okuyucuda da fark negatif okunmalı.
 */

/** Postanın sabit paleti. Tema değişkeni YOK — bkz. dosya başı. */
const INK = "#18181b"
const MUTED = "#71717a"
const LINE = "#e4e4e7"
const PAGE = "#f4f4f5"
const NEG = "#b42318"
const FONT =
  "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif"

/** Metni HTML'e gömülebilir hâle getirir. Merkez adları ve kullanıcının
 *  serbest notu buradan geçer — ikisi de dışarıdan gelen metin. */
function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

/**
 * ═══ GÖMÜLÜ MASKOT ═════════════════════════════════════════════════════
 *
 * İstek (2026-09-16): *"tyroTrade yazısının ve alttaki metinin soluna orb
 * maskotu koyalım çalışıyor ifadesi ile mail içeriğinde."*
 *
 * ⚠️ **SVG DEĞİL PNG, VE ADRES DEĞİL BAYT.** Üç yol denendi ve ikisi
 * yapısal olarak ölü: Outlook'un masaüstü istemcisi (Word motoru) SVG
 * ÇİZMİYOR, Gmail gövdeye giren SVG'yi atıyor; `data:` URI'yi de ikisi
 * birden engelliyor. Kalan tek güvenilir yol postanın KENDİ ekine
 * gömmek (`cid:`) — Outlook imzalarının yaptığı şeyin aynısı ve bu
 * depoda okuma tarafı zaten yazılı (posta önizlemesindeki `cid:` çözücü).
 *
 * ⚠️ **UZAK ADRES YASAK** (dosya başındaki kural): `https://…png` yazmak
 * klasik okundu-bilgisi sayılır ve varsayılan olarak engellenir.
 *
 * ⚠️ **PAKETE BİNMEZ.** Base64 bir sabit olsaydı Bildirimler rota parçası
 * ~35 KB şişerdi; dosya `public/mail/` altında duruyor ve YALNIZ gönderim
 * anında, aynı kökten okunuyor.
 *
 * ⚠️ **EN İYİ ÇABA: OKUNAMAZSA POSTA YİNE GİDER.** Görsel bir süs, veri
 * değil; bir görsel yüzünden bütçe aşımı postasını düşürmek yanlış olurdu.
 * `withMascot` false olunca başlık tek kolona iner.
 */
export const MASCOT_CID = "tyro-mascot"
const MASCOT_PATH = "/mail/tyro-working.png"
/** Gövdede çizileceği genişlik (dosya 2× — 128×137). */
const MASCOT_W = 64
const MASCOT_H = 68

/**
 * Maskotu Graph'ın `fileAttachment` şekline çevirir.
 * @returns {Promise<object|null>} okunamazsa `null` — posta yine gider.
 */
export async function loadMascotAttachment(appUrl) {
  try {
    const base = appUrl || (typeof window !== "undefined" ? window.location.origin : "")
    const res = await fetch(`${base}${MASCOT_PATH}`)
    if (!res.ok) return null
    const buf = await res.arrayBuffer()
    return {
      "@odata.type": "#microsoft.graph.fileAttachment",
      name: "tyro.png",
      contentType: "image/png",
      // ⚠️ İKİSİ DE ŞART: `isInline` eki dosya listesinden düşürür (okuyan
      // "bir ek var" sanmasın), `contentId` de gövdedeki cid: adresini
      // karşılar. Biri eksikse görsel çizilmez ya da ek olarak görünür.
      isInline: true,
      contentId: MASCOT_CID,
      contentBytes: toBase64(buf),
    }
  } catch {
    return null
  }
}

/**
 * "16.09.2026 14:22" — hesaplama anı.
 *
 * ⚠️ **TEK TARİF**: aynı damga hem postanın dipnotunda hem Bildirimler
 * sayfasının hüküm şeridinde yazılıyor. İki kopya, aynı anı iki farklı
 * biçimde basan iki yüzey demekti.
 */
export function formatComputedAt(at, locale) {
  if (!at) return ""
  const time = new Intl.DateTimeFormat(locale || "tr", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(at))
  return `${formatDate(at)} ${time}`
}

/** Ay etiketi — ekrandaki ile aynı biçim. */
export function monthLabelOf(period, locale) {
  if (!period) return ""
  return new Intl.DateTimeFormat(locale || "tr", { month: "long", year: "numeric" }).format(
    new Date(`${period}-01T00:00:00`),
  )
}

/**
 * Postanın HTML gövdesi.
 *
 * @param {object} p
 * @param {Array}  p.items      anlık görüntünün uyarı satırları
 * @param {string} p.period     "YYYY-AA"
 * @param {string} p.computedAt hesaplama anı (biçimlenmiş metin)
 * @param {string} p.note       gönderenin serbest notu (boş olabilir)
 * @param {string} p.appUrl     uygulamanın kökü (window.location.origin)
 * @param {boolean} p.withMascot gömülü maskot eki VAR mı (yoksa başlık tek kolon)
 * @param {string} p.sentBy    gönderenin adı — YALNIZ paylaşılan kutudan giderken
 * @param {string} [p.scopeNote] dipnottaki KAPSAM cümlesi. Varsayılanı
 *   "yalnız gönderenin yetkili olduğu merkezler" — bir İNSANIN kendi
 *   kutusundan gönderdiği postanın doğrusu. Haftalık otomatik gönderim
 *   bunu EZMEK ZORUNDA: orada gönderen bir kişi değil, tablo da o
 *   kişinin yetkisiyle değil merkezin SORUMLUSUNA göre süzülü. Cümleyi
 *   olduğu gibi bırakmak, postanın en önemli satırını yalan yapardı.
 * @param {string} p.locale
 * @param {Function} p.t        sözlük — metin BURADA yeniden yazılmaz
 */
export function buildAlertsMailHtml({
  items,
  period,
  computedAt,
  note,
  appUrl,
  withMascot = false,
  sentBy = "",
  scopeNote,
  ownerOf = () => [],
  locale,
  t,
}) {
  const nf = new Intl.NumberFormat(locale || "tr", { maximumFractionDigits: 0 })
  const month = monthLabelOf(period, locale)
  const total = items.reduce((s, a) => s + (a.overrunUsd || 0), 0)
  const out = []

  // ⚠️ **BÜYÜK HARF CSS İLE DEĞİL JS İLE.** text-transform:uppercase
  // Türkçe'de "Maliyet merkezi" → "MALIYET MERKEZI" yazıyor (noktasız I) ve
  // posta istemcilerinin çoğu lang özniteliğine bakmıyor. toLocaleUpperCase
  // her istemcide aynı sonucu verir, çünkü dönüşüm BURADA yapılıp gövdeye
  // hazır metin olarak giriyor.
  const up = (x) => String(x ?? "").toLocaleUpperCase(locale || "tr")

  // Görünmeyen ön izleme satırı: gelen kutusu listesinde konunun ardından
  // okunan metin. Yazılmazsa istemci gövdenin ilk kelimelerini alır ve orada
  // duran şey stil artığı olabiliyor.
  const preheader = t("alerts.mail.preheader")
    .replace("{n}", String(items.length))
    .replace("{month}", month)

  out.push('<!doctype html><html lang="' + esc(locale || "tr") + '"><head><meta charset="utf-8">')
  out.push('<meta name="viewport" content="width=device-width,initial-scale=1">')
  out.push("</head>")
  out.push(
    '<body style="margin:0;padding:0;background:' +
      PAGE +
      ';font-family:' +
      FONT +
      ';-webkit-text-size-adjust:100%;">',
  )
  out.push(
    '<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">' +
      esc(preheader) +
      "</div>",
  )
  out.push(
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:' +
      PAGE +
      ';padding:24px 12px;"><tr><td align="center">',
  )
  out.push(
    '<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:100%;background:#ffffff;border:1px solid ' +
      LINE +
      ';border-radius:14px;">',
  )

  // ── başlık ───────────────────────────────────────────────────────────
  // SOLDA MASKOT, SAĞDA METİN (2026-09-16, istek üzerine). Marka adı hâlâ
  // METİN — maskot onun yerine geçmiyor, yanında duruyor; görsel
  // engellenirse ya da okunamazsa kimlik yine yazılı kalır.
  //
  // ⚠️ İKİ HÜCRELİ TABLO, flex DEĞİL: Outlook'un Word motoru flexbox
  // bilmiyor (dosya başındaki kural). valign="top" ŞART — varsayılan
  // ORTALAMA, yani üç satırlık metnin yanında maskot aşağı kayardı.
  out.push('<tr><td style="padding:24px 24px 4px 24px;">')
  out.push('<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>')
  if (withMascot) {
    // ⚠️ width/height ÖZNİTELİK OLARAK DA YAZILIR: Outlook satır içi CSS
    // ölçüsünü yok sayıp dosyanın kendi 128 pikselini çizebiliyor.
    // ⚠️ alt="" — maskot bir SÜS; engellendiğinde kutuda metin artığı
    // bırakmasın (kimliği zaten yanındaki tyroTrade satırı taşıyor).
    out.push(
      '<td valign="top" style="padding-right:14px;"><img src="cid:' +
        MASCOT_CID +
        '" width="' + MASCOT_W + '" height="' + MASCOT_H +
        '" alt="" style="display:block;border:0;outline:none;width:' +
        MASCOT_W + 'px;height:' + MASCOT_H + 'px;"></td>',
    )
  }
  out.push('<td valign="top">')
  // ⚠️ **MARKA SATIRI SÖNÜK DEĞİL MÜREKKEPTE** (2026-09-18, istek üzerine:
  // *"mesaj içeriğinde tyroTrade yazısı bold olsun"*). Ağırlık zaten 700'dü;
  // okunmamasının sebebi RENKTİ — `FAINT` (#a1a1aa) kaşın rengi ve postanın
  // kimliğini taşıyan tek metni kaşa indiriyordu. Konu satırı artık
  // "tyroAlert" diye başladığı için gövdedeki "tyroTrade" postanın hangi
  // üründen geldiğini söyleyen TEK yer.
  out.push(
    '<div style="font-size:11px;font-weight:700;letter-spacing:.13em;color:' +
      INK +
      ';">' +
      // ⚠️ **MARKA ADI BÜYÜK HARFE ÇEVRİLMEZ.** Görünen ad `tyroTrade`
      // ("tyro" + renkli "Trade", bkz. CLAUDE.md "Marka kuralları");
      // `up()` onu "TYROTRADE" yapıyordu ve sahada bildirildi. `up()`
      // KAŞLAR içindir — marka bir kaş değil, addır.
      esc("tyroTrade") +
      "</div>",
  )
  out.push(
    '<div style="margin-top:8px;font-size:20px;line-height:1.25;font-weight:600;color:' +
      INK +
      ';">' +
      esc(t("alerts.dialog.title").replace("{n}", String(items.length))) +
      "</div>",
  )
  out.push(
    '<div style="margin-top:6px;font-size:13px;line-height:1.5;color:' +
      MUTED +
      ';">' +
      esc(t("alerts.dialog.subtitle").replace("{month}", month)) +
      "</div>",
  )
  out.push("</td></tr></table>")
  out.push("</td></tr>")

  // ── gönderenin notu (varsa) ──────────────────────────────────────────
  // Satır sonları korunur: kullanıcı yazdığını okunur bulmalı.
  if (note && note.trim()) {
    out.push('<tr><td style="padding:16px 24px 0 24px;">')
    out.push(
      '<div style="padding:12px 14px;background:' +
        PAGE +
        ";border-radius:10px;font-size:13px;line-height:1.55;color:" +
        INK +
        ';">' +
        esc(note.trim()).replace(/\n/g, "<br>") +
        "</div>",
    )
    out.push("</td></tr>")
  }

  // ── özet şeridi ──────────────────────────────────────────────────────
  // Ekranın hüküm şeridiyle aynı üç hücre ve AYNI işaret: toplam da
  // FARKtır, yani eksi yazılır.
  out.push('<tr><td style="padding:20px 24px 0 24px;">')
  out.push(
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>',
  )
  const cells = [
    [t("alerts.total.label"), nf.format(-total), NEG],
    [t("alerts.count.label"), String(items.length), INK],
    [t("alerts.period.label"), month, INK],
  ]
  cells.forEach(([label, value, color], i) => {
    out.push(
      '<td width="33%" valign="top" style="padding:0 ' +
        (i === 2 ? "0" : "12px") +
        " 0 " +
        (i === 0 ? "0" : "12px") +
        ";" +
        (i === 0 ? "" : "border-left:1px solid " + LINE + ";") +
        '">',
    )
    out.push(
      '<div style="font-size:10px;font-weight:700;letter-spacing:.13em;color:' +
        MUTED +
        ';">' +
        esc(up(label)) +
        "</div>",
    )
    out.push(
      '<div style="margin-top:6px;font-size:18px;font-weight:600;color:' +
        color +
        ';">' +
        esc(value) +
        "</div>",
    )
    out.push("</td>")
  })
  out.push("</tr></table>")
  out.push("</td></tr>")

  // ── tablo ────────────────────────────────────────────────────────────
  // Kolon adları EKRANIN kendi anahtarları: uyarı ile gidilecek tablo aynı
  // kelimeyi söylemek zorunda. Sıra BÜTÇE → PLANLANAN → GERÇEKLEŞEN → FARK.
  out.push('<tr><td style="padding:20px 24px 0 24px;">')
  out.push(
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">',
  )
  const heads = [
    [t("alerts.mail.col.center"), "left"],
    [t("fc.pnl.col.budgetMonth"), "right"],
    [t("fc.pnl.col.projected"), "right"],
    [t("fc.pnl.col.actual"), "right"],
    [t("fc.pnl.col.variance"), "right"],
  ]
  out.push("<tr>")
  heads.forEach(([label, align]) => {
    out.push(
      '<th align="' +
        align +
        // Gövde hücreleriyle AYNI pay: paysız başlıklar yan yana tek kelime
        // gibi okunuyordu (ölçüldü, önizleme turu).
        '" style="padding:0 ' +
        (align === "left" ? "8px 8px 0" : "0 8px 8px") +
        ";font-size:10px;font-weight:700;letter-spacing:.1em;color:" +
        MUTED +
        ";border-bottom:1px solid " +
        LINE +
        ';">' +
        esc(up(label)) +
        "</th>",
    )
  })
  out.push("</tr>")

  items.forEach((a) => {
    const hasBudget = a.hasBudget ?? a.budgetUsd > 0
    const planned = a.plannedUsd ?? 0
    out.push("<tr>")
    out.push(
      '<td align="left" valign="top" style="padding:11px 8px 11px 0;font-size:13px;font-weight:600;color:' +
        INK +
        ";border-bottom:1px solid " +
        LINE +
        ';">' +
        esc(alertCenterName(a)),
    )
    // ── SORUMLU (2026-09-21, istek üzerine) ────────────────────────────
    // Ekranla AYNI yer: merkez adının ALTINDA, aynı kaynaktan
    // (`costCenterOwners.ts`). Sorumlusu yazılmamış merkezde satır HİÇ
    // çizilmez — erişim listesine düşmek, seçilmemiş birini seçilmiş gibi
    // gösterirdi (gerekçe o dosyada).
    //
    // ⚠️ **ALTINCI KOLON AÇILMADI.** Gövde 600px ve dört sayısal kolon
    // var; beşinci bir metin kolonu merkez adını sıkıştırırdı. Ad
    // hücresinin alt satır idiyomu zaten mevcut — "bütçesiz" rozeti onu
    // kullanıyor.
    //
    // ⚠️ **ETİKETSİZ — ÇIPLAK AD** (2026-09-21, istek üzerine: *"owner
    // yazma mailde, direkt adını yaz yeterli"*). Bir tur "Sorumlu: <ad>"
    // diye yazıldı; gerekçesi, aynı hücrede ikinci bir alt satır daha
    // olması ("bütçesiz") ve ikisinin etiketsiz birebir aynı görünmesiydi.
    // Karar kullanıcınındır ve ayrım etiketsiz de duruyor:
    //
    //   • BÜYÜK HARF FARKI — merkez adı ERP yazımıyla tümü büyük, kişi
    //     adı değil; ekranda ayrımı taşıyan şeyin aynısı.
    //   • AĞIRLIK — ad 600, "bütçesiz" rozeti 500. Tek kademe, ama iki
    //     satır alt alta dururken okunuyor.
    //
    // ⚠️ Ekranın `sr-only` etiketi DURUYOR (`alerts.owner.label`): orada
    // görünür bir etiket hiç yoktu ve ekran okuyucunun iki adı ayırmak
    // için tek dayanağı o. Postada ekran okuyucu sorunu yok — tablo
    // kolonları ve hücre yapısı bağlamı zaten veriyor.
    // Sorumlular yetki tablosundan (`tyro_ownedcostcenters`); çağıran verir: ekran
    // `useCostCenterOwners`tan, haftalık iş TYRO'dan kendisi okur. İki sorumlu virgülle.
    const ownerNames = ownerOf(a.subject)
    if (ownerNames.length) {
      out.push(
        '<div style="margin-top:3px;font-size:11px;font-weight:600;color:' +
          MUTED +
          ';">' +
          esc(ownerNames.join(", ")) +
          "</div>",
      )
    }
    // Bütçesiz satır ROZETİNİ ad ile birlikte taşır: bütçe hücresindeki tire
    // tek başına "bütçe girilmemiş" demiyor.
    if (!hasBudget) {
      out.push(
        '<div style="margin-top:3px;font-size:11px;font-weight:500;color:' +
          MUTED +
          ';">' +
          esc(t("alerts.nobudget.badge")) +
          "</div>",
      )
    }
    out.push("</td>")
    const money = (v, empty) =>
      '<td align="right" valign="top" style="padding:11px 0 11px 8px;font-size:13px;color:' +
      (empty ? MUTED : INK) +
      ";border-bottom:1px solid " +
      LINE +
      ';white-space:nowrap;">' +
      esc(v) +
      "</td>"
    out.push(hasBudget ? money(nf.format(a.budgetUsd)) : money("—", true))
    out.push(planned !== 0 ? money(nf.format(planned)) : money("—", true))
    out.push(money(nf.format(a.actualUsd)))
    out.push(
      '<td align="right" valign="top" style="padding:11px 0 11px 8px;font-size:13px;font-weight:700;color:' +
        NEG +
        ";border-bottom:1px solid " +
        LINE +
        ';white-space:nowrap;">' +
        esc(nf.format(-(a.overrunUsd || 0))) +
        "</td>",
    )
    out.push("</tr>")
  })
  out.push("</table>")
  out.push("</td></tr>")

  // ── uygulamaya giden düğme ───────────────────────────────────────────
  // Rakamın doğduğu yer: bölüm başına bir düğme (`overspentLinks`). Energy merkezi yalnız tyroEnergy'de
  // raporlanır; tek bölümse tek düğme, karışık listede ikincisi çerçeveli. Süzgeçli adres, ekrandakiyle
  // AYNI yeri açar (bkz. `fixedCostsLink.js`).
  if (appUrl) {
    out.push('<tr><td style="padding:20px 24px 0 24px;">')
    overspentLinks(items, period).forEach((l, i) => {
      out.push(
        '<a href="' +
          esc(appUrl) +
          esc(l.path) +
          '" style="display:inline-block;margin:0 8px 8px 0;padding:10px 16px;font-size:13px;font-weight:600;text-decoration:none;border-radius:9px;' +
          (i === 0 ? "background:" + INK + ";color:#ffffff;" : "background:#ffffff;color:" + INK + ";border:1px solid #d4d4d4;padding:9px 15px;") +
          '">' +
          esc(t(l.labelKey)) +
          "</a>",
      )
    })
    out.push("</td></tr>")
  }

  // ── dipnot ───────────────────────────────────────────────────────────
  // ⚠️ **TEK SATIR, ÜÇ PARÇA** (2026-09-16, sahada: *"bunu basitleştir ya
  // çok uzun, kullanıcıya okuması rahat anlaşılır olsun"*). Üç ayrı satırdı
  // ve ilki EKRANIN notuydu (`alerts.note.formula`) — postada işe yaramayan
  // iki şey taşıyor: eksi/kırmızı açıklaması (tabloda zaten görünüyor) ve
  // ekrandaki parantez yazımına yapılan gönderme (okuyan o ekranda değil).
  //
  // ⚠️ **EKRANIN NOTUNA DOKUNULMADI.** Orada alt sınır ve dönem uyuşmazlığı
  // gibi başka gerçekler de yazılı; posta ayrı bir yüzey ve kendi kısa
  // metnini taşıyor (`alerts.mail.note`).
  //
  // ⚠️ **ÜÇÜNÜN DE KALMA SEBEBİ VAR**: formül rakamı doğrulanabilir yapar,
  // kapsam notu tablonun gönderenin yetkisiyle sınırlı olduğunu söyler
  // (bu postanın en önemli cümlesi), damga ise rakamın YAŞINI verir.
  out.push(
    '<tr><td style="padding:20px 24px 24px 24px;"><div style="border-top:1px solid ' +
      LINE +
      ';padding-top:14px;font-size:11px;line-height:1.7;color:' +
      MUTED +
      ';">',
  )
  out.push(
    esc(
      [
        t("alerts.mail.formula"),
        scopeNote ?? t("alerts.mail.scopeNote"),
        // ⚠️ YALNIZ paylaşılan kutudan giderken: kurumsal bir adresten gelen
        // posta "şirketin tam listesi" diye okunur, oysa tablo GÖNDERENİN
        // yetkisiyle sınırlı. Kendi kutusundan giderken kimden geldiği
        // zaten başlıkta yazıyor.
        sentBy ? t("alerts.mail.sentBy").replace("{name}", sentBy) : "",
        computedAt ? t("alerts.computedAt").replace("{ts}", computedAt) : "",
      ]
        .filter(Boolean)
        .join(" · "),
    ),
  )
  out.push("</div></td></tr>")

  out.push("</table></td></tr></table></body></html>")
  return out.join("")
}

/** Varsayılan konu — ay ve merkez sayısı gelen kutusunda okunmalı. */
export function defaultAlertsSubject({ items, period, locale, t }) {
  return t("alerts.mail.subjectDefault")
    .replace("{month}", monthLabelOf(period, locale))
    .replace("{n}", String(items.length))
}

/**
 * Postayı KULLANICININ KENDİ kutusundan gönderir.
 *
 * @returns {Promise<{ok:true} | {ok:false, reason:string, detail?:string}>}
 *   reason: "no-recipient" | "denied" | "send"
 */
export async function sendAlertsMail(
  instance,
  account,
  { to, cc, subject, html, attachments, from },
) {
  const toList = (to || []).filter((p) => p.address)
  if (toList.length === 0) return { ok: false, reason: "no-recipient" }

  // ⚠️ **ADRES VARSA O KUTUDAN, YOKSA KENDİ KUTUSUNDAN.** Sessiz yedek YOK:
  // paylaşılan kutu reddederse kendi kutusuna DÜŞÜLMEZ, çağıran hatayı
  // olduğu gibi alır — gönderen postanın hangi adresten çıktığını bilmek
  // zorunda (bkz. `ALERTS.mailFrom`).
  const shared = Boolean(from)
  const res = await graphPostNoContent(instance, account, {
    path: shared ? `/users/${encodeURIComponent(from)}/sendMail` : "/me/sendMail",
    scopes: shared ? MAIL_SEND_SHARED_SCOPES : MAIL_SEND_SCOPES,
    body: {
      message: {
        subject,
        // Dosya postasının aksine burada gövde HTML: içerik bir TABLO ve
        // düz metinde okunmaz. Gövdeyi kullanıcı yazmıyor, biz üretiyoruz.
        body: { contentType: "HTML", content: html },
        toRecipients: toList.map((p) => ({
          emailAddress: { address: p.address, name: p.name || undefined },
        })),
        ccRecipients: (cc || [])
          .filter((p) => p.address)
          .map((p) => ({ emailAddress: { address: p.address, name: p.name || undefined } })),
        // Gömülü görsel(ler). Boş dizi YAZILMAZ: bazı istemciler boş bir
        // attachments alanını "bu postanın eki var" diye işaretliyor.
        ...(attachments?.length ? { attachments } : {}),
      },
      saveToSentItems: true,
    },
  })
  if (res.status === STATUS.ready) return { ok: true }
  return {
    ok: false,
    // ⚠️ Paylaşılan kutudaki ret AYRI bir sebeptir: çözümü "tekrar dene"
    // değil, yöneticiden o kutuda Send As yetkisi istemek.
    reason: res.status === STATUS.denied ? (shared ? "denied-shared" : "denied") : "send",
    detail: res.error ?? String(res.httpStatus ?? ""),
  }
}
