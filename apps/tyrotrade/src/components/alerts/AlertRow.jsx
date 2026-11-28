import { ownersKnown, ownersOf, useCostCenterOwners } from "@/access/costCenterOwnersStore"
import { alertCenterName } from "@/lib/fixedCostsLink"
import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"

/**
 * ═══════════════════════════════════════════════════════════════════════
 *  TEK UYARI SATIRI — pencere ve sayfa AYNI bileşeni çizer
 * ═══════════════════════════════════════════════════════════════════════
 *
 * ⚠️ **SATIR CÜMLE DEĞİL KAYIT.** Bir tur satır şöyleydi: "Eylül 2026
 * bütçesi $89.224, gerçekleşen $104.000 — aşım $14.776." Rakamlar cümlenin
 * İÇİNE gömülüydü; göz tarayamıyor, okumak zorundaydı. Bugün sağa yaslı
 * hizalı bir manşet rakam ve altında tablonun KENDİ kolon adlarını taşıyan
 * kaş/değer şeridi var. Tam cümle kaybolmadı — `aria-label`da duruyor.
 *
 * ── İKİNCİ TUR (2026-09-10, istek üzerine): macOS/iOS dili ─────────────
 *
 * ⚠️ **SATIRDA ZEMİN YOK.** Kart zemini, halka, gölge ve kademe rayı
 * KALDIRILDI; satırlar ince bir ayırıcıyla ayrılıyor. Kullanıcının sözü:
 * "satırları da arkaplan rengi yapma… fontları duruma göre font rengi
 * yap… minimal bir estetik, mac gibi iphone gibi."
 *
 * ⚠️ **NEGATİFLİK KELİMEYLE DEĞİL İŞARETLE VE RENKLE ANLATILIR.** "AŞIM" /
 * "EKSİ FARK" kaşı ve kademe rozeti gitti; manşet artık FARKIN KENDİSİ,
 * eksi işaretiyle ve `--pl-neg` mürekkebinde. Kural 2 (renk tek başına
 * anlam taşımaz) KORUNUYOR: anlamı taşıyan şey EKSİ İŞARETİ, renk onu
 * pekiştiriyor.
 *
 * ⚠️ **PARA BİRİMİ RAKAMIN BAŞINDA YAZILMAZ** (istek üzerine). `$` satır
 * başına dört kez tekrar eden, sıfır bit taşıyan bir gliftı; birim artık
 * YÜZEY BAŞINA BİR KEZ söyleniyor (pencerenin ve sayfanın altyazısı).
 *
 * ⚠️ **TABLODAN SAPMA — BİLİNÇLİ.** `PnlGroupTable` negatifi muhasebe
 * parantezinde basar `(3.362)`; burada eksi işareti var. Aynı SAYI, farklı
 * yazım: bu bir defter değil bir bildirim yüzeyi ve parantez, yanında
 * kolon başlığı olmadan "negatif" diye okunmuyor.
 *
 * ── SORUMLU SATIRI (2026-09-21, istek üzerine) ─────────────────────────
 *
 * Merkez adının ALTINDA sorumlunun adı: "bu aşımı kim sahipleniyor". Kaynak
 * yetki tablosunun `tyro_ownedcostcenters` alanı (Güvenlik sayfası,
 * `costCenterOwnersStore.ts`) — erişim listesi DEĞİL. İkisi ayrı şey: erişim
 * kimin GÖREBİLDİĞİNİ söyler; sorumlu merkez başına bir ya da iki kişidir ve
 * yöneticinin seçtiği addır. İki sorumlu varsa adlar virgülle yazılır.
 *
 * ⚠️ **SORUMLUSU YAZILMAMIŞ MERKEZDE SATIR HİÇ ÇİZİLMEZ.** Erişim
 * listesinin ilk adına düşmek mümkündü ve yapılmadı — o listenin sırası
 * "önem sırası" diye hiçbir yerde tanımlı değil.
 *
 * ⚠️ **`onGo` YOK.** Kural her kayda SABİT `to: "/fixed-costs"` yazıyor;
 * N özdeş bağlantı satır başına ~28px yiyor ve satıra özel olmayan bir şey
 * vaat ediyordu. Eylem yüzey düzeyine, TEK kopya olarak taşındı.
 */

/**
 * Rakam. ⚠️ Para birimi YOK, gruplama locale'den, hizalama `tabular-nums`.
 * Negatifse EKSİ İŞARET + `--pl-neg`; pozitifte nötr mürekkep. İşareti
 * `Intl` basar, elle eklenmez (locale'in kendi eksi glifi).
 */
function Num({ value, locale, className, negClass = "text-pl-neg" }) {
  const text = new Intl.NumberFormat(locale || "tr", { maximumFractionDigits: 0 }).format(value)
  return <span className={cn("tabular-nums", value < 0 && negClass, className)}>{text}</span>
}

/**
 * Kaş + değer — figür şeridinin tek hücresi.
 *
 * ⚠️ **DAR KİPTE `display: contents`** (2026-09-14, sahada: *"notifications
 * içi çok düzensiz gözüküyor… daha simetrik yap, kaotik olmasın"*). Panel
 * 368px ve üç hücre yatay bir `flex-wrap` şeridiydi: "AYLIK BÜTÇE — PLANLANAN
 * 1.679" ilk satıra sığıyor, "GERÇEKLEŞEN 28" ikinciye taşıyordu. Nereye
 * sardığı verinin uzunluğuna bağlı olduğu için her satır BAŞKA yerden
 * kırılıyor ve liste dağınık okunuyordu.
 *
 * `contents` ile etiket ve değer ÜST ızgaranın doğrudan hücreleri oluyor:
 * etiketler solda, değerler sağda tek eksende. Geniş kipte (sayfa) hücre
 * yine yatay — orada şerit zaten sığıyor ve beğenilmişti.
 */
function Figure({ label, locale, compact, children }) {
  return (
    <span className="contents @[420px]/alertrow:flex @[420px]/alertrow:items-baseline @[420px]/alertrow:gap-1.5">
      <span
        lang={locale}
        className={cn(
          "text-[0.625rem] font-semibold uppercase leading-[0.8125rem] text-foreground/[0.55]",
          compact ? "tracking-[0.07em]" : "tracking-[0.11em]",
        )}
      >
        {label}
      </span>
      {/* Dar kipte değer sağa yaslı: manşet rakamıyla AYNI sağ eksende
          duruyor, yani satırın iki hizası var ve üçüncüsü yok. */}
      <span className="text-right @[420px]/alertrow:text-left">{children}</span>
    </span>
  )
}

/**
 * ⚠️ **PANEL SIKIŞIK ÇİZER, SAYFA DEĞİL** (`compact`, 2026-09-23, sahada:
 * *"bildirimlere tıklayınca içindeki yazılar büyük, çok yer kaplıyor"*).
 * Zil paneli header'dan sarkan bir ÖNİZLEME ve açıldığında dört satırı
 * zor gösteriyordu; sayfa ise tam liste ve orada ölçüler beğenilmişti.
 * Punto rampası bir kademe iner (ad 14,5 → 13 · manşet 19 → 15 · değer
 * 13 → 12), kaş punto TABANINDA kalır (10 px) ve yalnız harf aralığı
 * kısılır. Renk, sıra, eksen ve bileşen AYNI — ikinci bir satır tasarımı
 * değil, aynı satırın yoğun kipi.
 */
const DENSITY = {
  regular: {
    grid: "gap-y-2.5",
    name: "text-[0.90625rem]",
    owner: "mt-1 text-[0.71875rem] leading-[1.05rem]",
    head: "text-[1.1875rem]",
    sub: "text-[0.71875rem]",
    value: "text-[0.8125rem]",
    strip: "gap-y-1.5 @[420px]/alertrow:gap-y-1",
  },
  compact: {
    grid: "gap-y-1.5",
    name: "text-[0.8125rem]",
    owner: "mt-0.5 text-[0.6875rem] leading-[0.9375rem]",
    head: "text-[0.9375rem]",
    sub: "text-[0.6875rem]",
    value: "text-[0.75rem]",
    strip: "gap-y-1 @[420px]/alertrow:gap-y-0.5",
  },
}

export function AlertRow({ alert, read = false, scaleMax, compact = false, className }) {
  const d = DENSITY[compact ? "compact" : "regular"]
  const { t, locale } = useLocale()
  const hasBudget = alert.hasBudget ?? alert.budgetUsd > 0
  const planned = alert.plannedUsd ?? 0
  const pct = new Intl.NumberFormat(locale || "tr", { maximumFractionDigits: 0 })
  const monthLabel = new Intl.DateTimeFormat(locale || "tr", { month: "long", year: "numeric" })
    .format(new Date(`${alert.period}-01T00:00:00`))

  // Tam cümle KAYBOLMADI — ekran okuyucunun duyduğu şey bu.
  const sentence = t(hasBudget ? "alerts.overspend.title" : "alerts.nobudget.title")
    .replace("{center}", alertCenterName(alert))

  // ⚠️ Çubuk ORTAK PAYDADAN çizilir ve payda özetin TAMAMINDAN gelir — aynı
  // merkez iki yüzeyde farklı uzunlukta çizilemez. Payda yoksa (pencere, ya
  // da tek kayıt) çubuk HİÇ çizilmez: tek kayıtta payda kendisidir, çubuk
  // her zaman %100 dolar ve hiçbir şey söylemez.
  const ratio = scaleMax > 0 ? Math.min(1, (alert.overrunUsd || 0) / scaleMax) : null
  // ⚠️ **RAKAM ETİKETTEN KOYU.** Bir tur değerler /[0.72] ve okunmuş
  // satırda /[0.45] idi; sahada "silik gri, belli olmuyor" diye bildirildi.
  // Okunması gereken şey RAKAM: değer tam mürekkepte (okunmuşta bir kademe
  // geride), kaş her zaman /[0.55]. Solma artık YALNIZ bir kademe.
  const figureInk = read ? "text-foreground/[0.78]" : "text-foreground"
  // ⚠️ SORUMLU BİR YETKİ DEĞİL BİR ADDIR — erişim listesinden değil yetki
  // tablosunun sorumlu alanından gelir. Sorumlusu seçilmemiş merkezde satır
  // HİÇ çizilmez; erişim listesine düşmek, seçilmemiş birini seçilmiş gibi
  // gösterirdi.
  const ownerMap = useCostCenterOwners()
  // Liste okunmadıysa "sorumlu atanmamış" yazılmaz: bilinmiyor, yok değil.
  const ownersUnknown = !ownersKnown(ownerMap)
  const owners = ownersOf(ownerMap, alert.subject)
  const owner = owners.length ? { name: owners.map((o) => o.name).join(", ") } : null

  return (
    <div className={cn("@container/alertrow min-w-0 px-1 py-4", className)} aria-label={sentence}>
      {/* ⚠️ IZGARA, İÇ İÇE FLEX DEĞİL: rakam kolonu İKİ satır kaplar, şerit
          adın ALTINA gelir. Bir tur yan yana bir flex satırıydı ve şerit
          ikisinin altına düşüyordu — aradaki ~36px ölü boşluk kartı
          havalandırıyordu. Dar kipte tek sütun, DOM sırası okuma sırası. */}
      <div className={cn("grid min-w-0 grid-cols-1 gap-x-6 @[420px]/alertrow:grid-cols-[1fr_auto]", d.grid)}>
        {/* ── ad ─────────────────────────────────────────────────────── */}
        <span className="flex min-w-0 items-start gap-2 @[420px]/alertrow:col-start-1 @[420px]/alertrow:row-start-1">
          {/* Okunmadı noktası — iOS'un posta listesindeki jest. Renk
              PALETTEN; ayrımı şekil (varlığı/yokluğu) da taşır. */}
          {!read && (
            <>
              <span aria-hidden="true" className="mt-[0.4375rem] size-[0.4375rem] shrink-0 rounded-full bg-brand" />
              <span className="sr-only">{t("alerts.unread")}</span>
            </>
          )}
          {/* ⚠️ `truncate` DEĞİL `line-clamp-2`: kırpılmış bir merkez adı
              satırın ÖZNESİDİR ve `title=` ile telafi etmek dokunmatikte hiç
              açılmayan bir yola dayanmak olurdu. Ölçüldü: en uzun kanonik ad
              28 karakter (VENEZ - TRAVEL & HOSPITALITY). */}
          {/* ⚠️ AD VE SORUMLU TEK KOLON: okunmadı noktası adın İLK
              hattına hizalı kalsın diye nokta bu sarmalayıcının DIŞINDA
              duruyor. `min-w-0` şart — `line-clamp` taşıyan bir çocuğun
              ebeveyni daralmazsa ad kırpılmaz, satırdan taşar. */}
          <span className="min-w-0">
            <span
              className={cn(
                "line-clamp-2 font-semibold leading-snug tracking-[-0.012em]",
                d.name,
                // ⚠️ Okunmuş satırda bir tur /[0.55] idi ve merkez adı
                // okunmuyordu — ad satırın ÖZNESİ, solması bir kademeyle sınırlı.
                read ? "text-foreground/[0.78]" : "text-foreground",
              )}
            >
              {alertCenterName(alert)}
            </span>
            {/* ── SORUMLU ────────────────────────────────────────────────
                ⚠️ SAĞDAKİ İKİNCİL SATIRIN TARİFİNİN AYNISI (punto · ağırlık ·
                mürekkep · solma kademesi). Satırın artık iki ikincil metni
                var — biri adın altında, öteki manşetin altında — ve ikisi
                aynı tipografik kademede duruyor; ayrı yazılsalardı aynı
                satırda iki farklı "ikincil" ağırlığı olurdu.
                ⚠️ YENİ ALFA YOK: /[0.55] ↔ /[0.45], kapalı listeden.
                ⚠️ KAŞ (uppercase etiket) KONMADI — her satırda tekrar eden
                bir kelime, figür şeridinin kaşlarıyla karışırdı; ayrım
                BÜYÜK HARF farkının kendisi: merkez adları ERP yazımıyla
                tümü büyük, kişi adı değil.
                ⚠️ Görünür etiket olmadığı için ekran okuyucuya `sr-only`
                bir etiket ŞART: yoksa "VENEZ - TRADING, Mert Sungar"
                diye iki adı yan yana okur ve ikincisinin ne olduğu
                söylenmemiş olurdu.
                ⚠️ `truncate` DEĞİL `line-clamp-1`: uzun bir ad kırpılırken
                `title=` ile telafi edilemez (dokunmatikte hiç açılmaz) ve
                bu depoda kırpma üç noktayla görünür olmak zorunda. */}
            {owner ? (
              <span
                className={cn(
                  "line-clamp-1 font-medium",
                  d.owner,
                  read ? "text-foreground/[0.45]" : "text-foreground/[0.55]",
                )}
              >
                <span className="sr-only">{t("alerts.owner.label")}: </span>
                {owner.name}
              </span>
            ) : ownersUnknown ? null : (
              <span className={cn("line-clamp-1 font-medium text-warning", d.owner)}>{t("alerts.owner.none")}</span>
            )}
          </span>
        </span>

        {/* ── sayısal blok ───────────────────────────────────────────────
            ⚠️ NEFES ALIR: 128px taban, rakam ile alt satır arasında gerçek
            boşluk. Bir tur rakam ve rozet 2px aralıkla üst üsteydi ve "çok
            sıkışık" diye bildirildi. */}
        {/* ⚠️ Dar kipte manşet SOLDA, ikincil metin SAĞDA — altındaki
            etiket/değer ızgarasıyla AYNI iki eksen. Bir tur ikisi de serbestçe
            duruyordu ve satırda üç ayrı hiza vardı. */}
        <span className="flex items-baseline justify-between gap-3 @[420px]/alertrow:col-start-2 @[420px]/alertrow:row-start-1 @[420px]/alertrow:row-span-2 @[420px]/alertrow:min-w-[8rem] @[420px]/alertrow:shrink-0 @[420px]/alertrow:flex-col @[420px]/alertrow:items-end @[420px]/alertrow:justify-start @[420px]/alertrow:gap-2">
          {/* ⚠️ MANŞET = FARKIN KENDİSİ, eksi işaretiyle ve kırmızı. Bir tur
              mutlak büyüklük + "AŞIM" kaşı + yüzde rozeti vardı; kullanıcı
              "negatifliği yazıyla anlatmak yerine minus ve renk ile
              anlatabiliriz" dedi ve haklıydı — kaş her satırda tekrar eden,
              işaretin zaten söylediği bir kelimeydi. */}
          <Num
            value={-(alert.overrunUsd || 0)}
            locale={locale}
            className={cn("font-semibold leading-none tracking-[-0.02em]", d.head)}
          />
          {/* İkincil satır: oran ya da bütçesizlik. ROZET DEĞİL düz metin —
              hap, iki satırlık bir sayısal blokta gereksiz bir kutu. */}
          <span
            className={cn(
              "font-medium leading-none",
              d.sub,
              // ⚠️ SAĞ TARAFA DOKUNULMAZ (istek üzerine, beğenildi).
              read ? "text-foreground/[0.45]" : "text-foreground/[0.55]",
            )}
          >
            {hasBudget
              ? t("alerts.overspend.badge").replace("{pct}", pct.format(alert.overrunPct ?? 0))
              : t("alerts.nobudget.badge")}
          </span>
        </span>

        {/* ── FİGÜR ŞERİDİ ───────────────────────────────────────────────
            ⚠️ SIRA BÜTÇE → PLANLANAN → GERÇEKLEŞEN ve DEĞİŞTİRİLEMEZ
            ("BÜTÇE HER YERDE ÖNCE"). Manşetteki fark sıranın sonunda durur.
            ⚠️ Kaşlar YENİDEN YAZILMAZ, tablonun kendi anahtarları kullanılır:
            uyarı ile gidilen tablo aynı kelimeyi söylemek zorunda.
            ⚠️ NEGATİF DEĞER BURADA DA EKSİ + KIRMIZI: `actualUsd` İŞARETLİ
            bir rapor rakamıdır ve gerçek negatifleri belgelenmiş
            (VMESMYF000000261 iadesi). */}
        <div className={cn("grid grid-cols-[1fr_auto] items-baseline gap-x-3 @[420px]/alertrow:flex @[420px]/alertrow:flex-wrap @[420px]/alertrow:gap-x-4 @[420px]/alertrow:col-start-1 @[420px]/alertrow:row-start-2", d.strip)}>
          <Figure label={t("fc.pnl.col.budgetMonth")} locale={locale} compact={compact}>
            {hasBudget ? (
              <Num value={alert.budgetUsd} locale={locale} className={cn("font-semibold", d.value, figureInk)} />
            ) : (
              /* ⚠️ Hücre ATLANMAZ, `—` basılır: yuvaların şekli sabit kalır
                 ve göz satırdan satıra aynı yeri tarar. */
              <span className={cn("font-semibold text-foreground/[0.55]", d.value)}>—</span>
            )}
          </Figure>
          {/* ⚠️ `plannedUsd === 0` iken hücre HİÇ çizilmez: "0 planlanan",
              plana HİÇ girmemiş bir merkezi "sıfır planlamış" gibi okutur. */}
          {planned !== 0 && (
            <Figure label={t("fc.pnl.col.projected")} locale={locale} compact={compact}>
              <Num value={planned} locale={locale} className={cn("font-semibold", d.value, figureInk)} />
            </Figure>
          )}
          <Figure label={t("fc.pnl.col.actual")} locale={locale} compact={compact}>
            <Num value={alert.actualUsd} locale={locale} className={cn("font-semibold", d.value, figureInk)} />
          </Figure>
        </div>

        {/* ── SIRA ÇUBUĞU (yalnız sayfada, yalnız birden çok kayıtta) ────
            Ne söyler: bu fark, dönemin en büyüğünün ne kadarı.
            ⚠️ NÖTR DEĞİL, `--pl-neg`in SOLUK hâli: satırın tek rengi kırmızı
            ve çubuk onun uzunluk karşılığı; nötr gri bir çubuk aynı satırda
            ikinci bir görsel dil açardı.
            ⚠️ 2px TABANI BİR YUVARLAMADIR: 74× aralıkta en küçük satır 0,4
            piksele düşer ve "fark yok" gibi okunurdu; tam rakam yukarıda.
            ⚠️ `transition` YOK: değer mount'tan sonra hiç değişmiyor. */}
        {ratio !== null && (
          <div
            role="img"
            aria-label={t("alerts.bar.aria").replace("{pct}", pct.format(ratio * 100))}
            className="relative mt-1 h-[0.1875rem] w-full overflow-hidden rounded-full bg-[var(--plane-line-soft)] @[420px]/alertrow:col-span-2 @[420px]/alertrow:row-start-3"
          >
            <span
              className={cn("absolute inset-y-0 left-0 rounded-full", read ? "bg-pl-neg/25" : "bg-pl-neg/60")}
              style={{ width: `max(2px, ${(ratio * 100).toFixed(2)}%)` }}
            />
          </div>
        )}
      </div>
      <span className="sr-only">{monthLabel}</span>
    </div>
  )
}
