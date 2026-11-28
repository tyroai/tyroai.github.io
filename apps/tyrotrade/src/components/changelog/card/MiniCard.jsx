import { HugeiconsIcon } from "@hugeicons/react"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import ArrowExpand02Icon from "@hugeicons/core-free-icons/ArrowExpand02Icon"
import { MiniOrb } from "./MiniOrb"
import { pick } from "../entryText"
import { cn } from "@/lib/utils"
import "./SpeakingVariants.css"

/**
 * YENİLİKLER — MİNİ KART (2026-09-12, istek üzerine).
 *
 * İki yerde çizilir: TELEFONDA (kart oraya sığmıyor) ve MASAÜSTÜNDE
 * KÜÇÜLTÜLMÜŞ hâlde (2026-09-13). Tek fark sağdaki kontrol — telefonda
 * chevron, küçültülmüşte BÜYÜT düğmesi.
 *
 * ⚠️ **MİNİ, KÜÇÜLTÜLMÜŞ DEĞİL.** Bu depoda bir tasarımı "sığsın" diye
 * parçalarını ayrı ayrı küçülterek sıkıştırmak İKİ KEZ reddedildi (bkz. AI
 * Hub'ın iki denemesi). Mini bir ÖLÇEK değil, kendi kompozisyonu: dikey
 * kart (sanat bandı → kaş → başlık → düğme) yatay bir şeride iniyor.
 *
 * ⚠️ **RENK SEÇİLEN GÖRÜNÜMÜ İZLER, DÜZEN İZLEMEZ** (2026-09-13, sahada:
 * *"voice light mini kartı voice gravity'nin mini kartı olamaz, renkler hiç
 * tutmuyor"*). Bir gün önceki *"mini görünümden BAĞIMSIZDIR"* kuralı bu
 * itirazla geri alındı — ama yalnız RENK ekseninde: kutu düzeni, ölçüler ve
 * DOM hâlâ TEK. İkinci bir mini tasarımı yazmak, aynı kompozisyonun iki
 * kopyası demekti. Reçeteler `SpeakingVariants.css`te ve kartlarınkiyle
 * AYNI kural bloğunda.
 *
 * ⚠️ **DÜZEN 2026-09-13'TE YENİDEN KURULDU** (sahada: *"yazılar,
 * genişletme butonu, sayılar antisimetrik ve kaotik gözüküyor, özensiz"*).
 * Ölçülen üç sebep vardı ve üçü de dar sidebar'da (224px kart) doğuyordu:
 *
 * 1. **KAŞ İKİ SATIRA SARIYORDU.** Metin sütununa ~104px kalıyor,
 *    "WHAT'S NEW" 10px + 0,12em aralıkla ~85px ve yanındaki sayaç hapı
 *    (~24px + boşluk) onu taşırıyordu. Sarınca kaş ile sayaç arasında
 *    açıklanamaz bir boşluk kalıyor ve satır "kayık" okunuyordu.
 * 2. **SAYAÇ ORTADA ASILI KALIYORDU**: kaşın sağına yaslıydı ama kaş
 *    sarıldığı için kartın ortasına düşüyordu.
 * 3. **SAĞDAKİ KONTROL 2+2 SATIRLIK BİR BLOĞA GÖRE ORTALANIYORDU**, yani
 *    ne kaşla ne başlıkla hizalıydı.
 *
 * Çözüm: **sayaç KÜRENİN KÖŞESİNE indi** (emsal: daraltılmış ray da rakamı
 * ikonun köşesinde bir noktaya indiriyor), kaş `nowrap` + `truncate` ile
 * TEK satıra çivilendi, kontrol de kürenin ve metin bloğunun ortak dikey
 * eksenine oturdu. Sonuç: soldan sağa üç kolon, üçü de aynı eksende.
 *
 * ⚠️ **KÖK `<button>` DEĞİL, GERİLMİŞ BİR KAPLAMA.** İki eylem var (karta
 * git · büyüt) ve iç içe düğme GEÇERSİZ HTML. Kök `div`, kartın tamamını
 * kaplayan görünmez bir düğme (`absolute inset-0`, adını `sr-only` metin
 * veriyor) ve onun ÜSTÜNDE (`relative z-10`) büyüt düğmesi. DOM sırası
 * kritik: kaplama önce gelmezse büyüt düğmesi altta kalır.
 */
export function WhatsNewMiniCard({ t, locale, entry, unread, active, variant, onGo, onRestore }) {
  const title = pick(entry.title, locale)
  return (
    <div
      className={cn(
        "wn-mini group relative flex w-full items-center gap-2.5 rounded-xl border p-2 text-left transition",
        "focus-within:ring-2 focus-within:ring-brand/40",
        variant === "gravity" && "wn-mini--gravity",
        active && "ring-1 ring-brand/45",
      )}
    >
      <span className="relative shrink-0">
        <MiniOrb />
        {unread > 0 && (
          /* ⚠️ SAYAÇ KÜRENİN KÖŞESİNDE, KAŞIN YANINDA DEĞİL. Dar sidebar'da
             kaşın yanında durduğunda onu iki satıra sarıyordu (ölçüldü).
             Emsal: daraltılmış rayda da rakam ikonun köşesine iniyor. */
          <span className="wn-mini-badge absolute -top-0.5 -right-0.5 grid min-w-4 place-items-center rounded-full px-1 text-[0.5625rem] font-bold leading-4">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </span>

      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        {/* `lang` şart: CSS büyük harf kuralı Türkçe'de `i → İ` için dili
            bilmek zorunda. `nowrap` + `truncate`: sarmak yerine kırpılır —
            kaş sabit bir metin, ilk kelimesi okununca zaten anlaşılıyor. */}
        <span
          lang={locale}
          className="wn-mini-eyebrow truncate whitespace-nowrap text-[0.59375rem] font-semibold uppercase tracking-[0.1em]"
        >
          {t("whatsNew.title")}
        </span>
        {/* İki satır tavanı: üçüncü satır kartı ~84px'e çıkarıyor ve
            telefonda kazanılan yerin dörtte birini geri alıyordu. */}
        <span className="wn-mini-title line-clamp-2 text-[0.75rem] font-medium leading-[1.3]">
          {title}
        </span>
      </span>

      <button
        type="button"
        onClick={() => onGo(`/whats-new#${entry.id}`)}
        className="absolute inset-0 rounded-xl focus-visible:outline-none"
      >
        <span className="sr-only">{`${t("whatsNew.title")}: ${title}`}</span>
      </button>

      {onRestore ? (
        <button
          type="button"
          onClick={onRestore}
          aria-label={t("whatsNew.card.maximize")}
          className={cn(
            "wn-mini-ctl relative z-10 grid shrink-0 place-items-center rounded-md transition",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
            /* Ses kartının küçült düğmesiyle AYNI dokunma tabanı: fare 28px,
               kaba işaretçi 44px — CLAUDE.md'nin literal kuralı. */
            "[min-height:max(1.75rem,28px)] [min-width:max(1.75rem,28px)]",
            "[@media(pointer:coarse)]:size-11",
          )}
        >
          <HugeiconsIcon icon={ArrowExpand02Icon} className="size-4" strokeWidth={2} />
        </button>
      ) : (
        /* Chevron da AYNI kutuyu kaplar: telefonda ve masaüstünde metin
           sütununun genişliği değişmesin, yani iki yüzeyde satır aynı yerde
           kırpılsın. */
        <span className="wn-mini-ctl grid shrink-0 place-items-center [min-height:max(1.75rem,28px)] [min-width:max(1.75rem,28px)]">
          <HugeiconsIcon icon={ArrowRight01Icon} className="size-4" strokeWidth={2} aria-hidden="true" />
        </span>
      )}
    </div>
  )
}
