import { useRef, useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import Idea01Icon from "@hugeicons/core-free-icons/Idea01Icon"
import Bookmark02Icon from "@hugeicons/core-free-icons/Bookmark02Icon"
import { useLocale } from "@/hooks/useLocale"
import { usePrompts } from "@/hooks/usePrompts"
import { promptIcon } from "./promptIcons"
import { PromptText } from "./PromptText"
import { cn } from "@/lib/utils"

const RING = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"

/** Şeritte ilk anda kaç sekme görünür. Gerisi "+n" ile açılır. */
const VISIBLE_TABS = 4

/** Bir sekmenin kart olarak gösterdiği en fazla öneri sayısı. */
const CARDS_PER_TAB = 4

/** "Favoriler" sekmesinin id'si — katalogda karşılığı yok, açılış önerileri. */
const POPULAR = "__popular__"

/**
 * Boş sohbetin altındaki öneri yüzeyi.
 *
 * Yüzey SEKMELİ: bestecinin hemen altında konu sekmeleri, onların altında
 * seçili sekmenin önerileri KART olarak. Kartların düz metin listesinden
 * farkı, başlığın cümleyi bir bakışta özetlemesi — altı istemlik bir metin
 * yığınında kullanıcı hangi satırın ne yaptığını okumak zorunda kalıyordu.
 *
 * İlk sekme "Favoriler": sohbet açılınca ya da asistan değişince görünen dört
 * kart artık bir sekmenin içeriği, ekranda öylece duran bir blok değil.
 * Böylece "bu kartlar nereden geliyor, başkası var mı" sorusunun cevabı
 * yüzeyin kendisinde duruyor.
 *
 * Sekme başına EN FAZLA dört kart. Katalog sırası zaten en çok işe yarayanı
 * öne koyuyor; tamamı Öneri Laboratuvarı'nda ve "Tümü" çipi oraya açılıyor.
 *
 * Kırılım VIEWPORT değil KAPSAYICI: sohbet bir dock içinde de açılıyor
 * (340-760 px) ve `sm:` orada yanlış cevabı veriyor.
 */
export function PromptStarters({ agentName, onPick, onOpenLab, collapsed = false }) {
  const { t } = useLocale()
  const { topics: allTopics, starters } = usePrompts(agentName)
  /**
   * ⚠️ **ŞERİT KATALOĞUN TAMAMINI ÇİZMEZ** (2026-09-14, istek üzerine:
   * *"TYRO Office'den chatteki Doküman ve Yazışma grubunu kaldır, fazlalık;
   * lab'da kalsın ama chat altında görmeye gerek yok"*).
   *
   * Şerit bestecinin hemen altında ve boş sohbetin her açılışında göz önünde;
   * Öneri Laboratuvarı ise ampul düğmesiyle İSTENEREK açılıyor. `labOnly`
   * işaretli konu katalogda duruyor, aranabiliyor ve laboratuvarda tam
   * listesiyle çıkıyor — yalnız bu şeritte çizilmiyor.
   *
   * ⚠️ Süzgeç KATALOĞA değil YÜZEYE ait: veriyi kırpmak konuyu Lab'dan da
   * silerdi ve "hiçbir konu gizlenmez" kuralı (aşağıdaki `Tümü · {n}` çipi)
   * orada hâlâ geçerli.
   */
  const topics = allTopics.filter((tp) => !tp.labOnly)
  const [openId, setOpenId] = useState(POPULAR)
  // Roving tabindex: şerit tek Tab durağı, içinde ok tuşlarıyla gezilir.
  const [focusedChip, setFocusedChip] = useState(0)
  const [showAll, setShowAll] = useState(false)
  const rowRef = useRef(null)

  // Dar alanda kartlar KAPALI başlar. Kapsayıcı sorgusu bunu tek başına
  // yapamaz: hangi konunun açık olduğu React durumu ve bir CSS kuralı onu
  // değiştiremez — kapalıyken HİÇBİR çip seçili görünmemeli, yoksa panel
  // yokken seçili duran bir sekme kalırdı.
  // `collapsed` — kartlar kapalı başlar (sohbet ekranı her yüzeyde verir); şerit tek satır kalır
  // ve kartlar ancak bir konuya basılınca açılır. Kararı YÜZEY verir, ölçüm
  // değil: bir dönem şeridin genişliği ölçülüyordu ama dock kullanıcı
  // tarafından 340-760 px arasında boyutlandırılıyor, yani geniş açılmış bir
  // dock ölçüme "sayfa" diye görünüyor ve kartlar yine geliyordu (bildirilen
  // hata). `App.jsx` dock ile sayfayı zaten `isChat` ile ayırıyor.
  const [panelOpen, setPanelOpen] = useState(false)

  if (topics.length === 0) return null

  const popular = {
    id: POPULAR,
    label: t("prompts.popular"),
    iconHint: "star",
    prompts: starters,
  }
  const tabs = starters.length > 0 ? [popular, ...topics] : topics
  const hidden = showAll ? 0 : Math.max(0, tabs.length - VISIBLE_TABS)
  const shown = hidden > 0 ? tabs.slice(0, VISIBLE_TABS) : tabs
  const hasToggle = hidden > 0 || showAll
  const stops = shown.length + (hasToggle ? 1 : 0) + 1
  const focusIndex = Math.min(focusedChip, stops - 1)

  // Seçili sekme TÜRETİLİR: asistan değişince küme de değişiyor ve saklanan
  // id artık var olmayabiliyor.
  const active = tabs.find((x) => x.id === openId) ?? tabs[0]
  const cards = (active?.prompts ?? []).slice(0, CARDS_PER_TAB)
  // Geniş alanda panel HER ZAMAN açık — bugünkü davranış değişmedi.
  const showCards = !collapsed || panelOpen

  function pickTab(id) {
    if (collapsed) {
      // Açık konuya tekrar basmak KAPATIR: açan jestin tersi aynı jesttir.
      if (id === openId && panelOpen) {
        setPanelOpen(false)
        return
      }
      setPanelOpen(true)
    }
    setOpenId(id)
  }

  function moveFocus(next) {
    const i = (next + stops) % stops
    setFocusedChip(i)
    rowRef.current?.querySelectorAll("[data-chip]")[i]?.focus()
  }

  function onStripKeyDown(e) {
    if (e.key === "ArrowRight") {
      e.preventDefault()
      moveFocus(focusIndex + 1)
    } else if (e.key === "ArrowLeft") {
      e.preventDefault()
      moveFocus(focusIndex - 1)
    } else if (e.key === "Home") {
      e.preventDefault()
      moveFocus(0)
    } else if (e.key === "End") {
      e.preventDefault()
      moveFocus(stops - 1)
    }
  }

  return (
    <div className="w-full">
      {/* GENİŞ ALANDA SARAR, DAR ALANDA KAYAR. Dört sekme + "+n" + "Tümü"
          çoğu genişlikte tek satır; sarmak, kesilen bir çipten iyidir. */}
      <div
        /* Dar alanda çipler bir PANELİ AÇIP KAPATIYOR, sekme değiştirmiyor.
           `role="tablist"` orada yanlış söz: ARIA bir tablist'te her zaman
           seçili bir sekme bekler, oysa kapalıyken hiçbiri seçili değil.
           Akordiyon düğmeleri `aria-expanded` ile kendini anlatır. */
        ref={rowRef}
        onKeyDown={onStripKeyDown}
        className="mx-auto flex w-full max-w-2xl flex-wrap items-center justify-center gap-1.5 @max-lg/chat:w-fit @max-lg/chat:max-w-full @max-lg/chat:flex-nowrap @max-lg/chat:justify-start @max-lg/chat:overflow-x-auto @max-lg/chat:overscroll-x-contain @max-lg/chat:[scrollbar-width:none] @max-lg/chat:[&::-webkit-scrollbar]:hidden"
      >
        {/* Sekme listesi yalnız sekmeleri sarar ("+n" ve "Tümü" sekme değil; tablist'in içinde
            durmaları ARIA'yı bozuyordu). `contents`: düzen dış satırda kalır. */}
        <div role={collapsed ? undefined : "tablist"} aria-label={t("prompts.topics")} className="contents">
        {shown.map((tab, i) => {
          // Kapalıyken HİÇBİRİ seçili değil: paneli olmayan seçili bir
          // sekme, kullanıcıya olmayan bir içeriği vaat ederdi.
          const selected = tab.id === active?.id && showCards
          return (
            <button
              key={tab.id}
              type="button"
              role={collapsed ? undefined : "tab"}
              data-chip=""
              tabIndex={focusIndex === i ? 0 : -1}
              onFocus={() => setFocusedChip(i)}
              aria-selected={collapsed ? undefined : selected}
              aria-expanded={collapsed ? selected : undefined}
              aria-controls="prompt-tab-panel"
              onClick={() => pickTab(tab.id)}
              className={cn(
                "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[0.8125rem] font-medium transition @max-lg/chat:h-8 @max-lg/chat:px-3 @max-lg/chat:text-[0.78125rem]",
                RING,
                selected
                  ? "border-brand/40 bg-brand/10 text-brand-ink"
                  : "border-border/70 bg-background text-foreground/80 hover:text-foreground",
              )}
            >
              <HugeiconsIcon
                icon={tab.id === POPULAR ? Bookmark02Icon : promptIcon(tab.iconHint)}
                className={cn("size-4 shrink-0", selected ? "text-brand-ink" : "text-brand-via")}
                strokeWidth={1.7}
              />
              {tab.label}
            </button>
          )
        })}
        </div>

        {/* "+2" ⇄ "Daha az" — aynı çip iki yönde çalışır. */}
        {hasToggle && (
          <button
            type="button"
            data-chip=""
            tabIndex={focusIndex === shown.length ? 0 : -1}
            onFocus={() => setFocusedChip(shown.length)}
            aria-expanded={showAll}
            onClick={() => {
              if (showAll) {
                setShowAll(false)
                // Seçili sekme artık görünmüyorsa ilkine dön: sekmesi olmayan
                // bir panel, kullanıcının nerede olduğunu bilememesi demek.
                if (!tabs.slice(0, VISIBLE_TABS).some((x) => x.id === openId)) setOpenId(tabs[0].id)
              } else {
                setShowAll(true)
              }
            }}
            aria-label={showAll ? t("prompts.lessTopicsLabel") : t("prompts.moreTopicsLabel", { n: hidden })}
            className={cn(
              "inline-flex h-9 shrink-0 items-center rounded-full border border-border/70 bg-background px-3 text-[0.8125rem] font-medium text-foreground/70 transition hover:text-foreground @max-lg/chat:h-8 @max-lg/chat:px-2.5 @max-lg/chat:text-[0.78125rem]",
              RING,
            )}
          >
            {showAll ? t("prompts.lessTopics") : t("prompts.moreTopics", { n: hidden })}
          </button>
        )}

        <button
          type="button"
          data-chip=""
          tabIndex={focusIndex === stops - 1 ? 0 : -1}
          onFocus={() => setFocusedChip(stops - 1)}
          onClick={onOpenLab}
          aria-label={t("prompts.allPrompts")}
          className={cn(
            "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-dashed border-border bg-background px-3.5 text-[0.8125rem] font-medium text-foreground/70 transition hover:border-brand/40 hover:text-foreground @max-lg/chat:h-8 @max-lg/chat:px-3 @max-lg/chat:text-[0.78125rem]",
            RING,
          )}
        >
          <HugeiconsIcon icon={Idea01Icon} className="size-4 shrink-0 text-brand-via" strokeWidth={1.7} />
          {/* ⚠️ SAYI `allTopics`TEN: bu çip LABORATUVARI açıyor ve orada
              `labOnly` konular da var. Süzülmüş sayıyı yazmak "Tümü · 3"
              deyip 5 konu açmak olurdu — deponun kendi kuralı: tavan ile
              sayı birbirini yalanlamaz. */}
          {t("prompts.allWithCount", { n: allTopics.length })}
        </button>
      </div>

      {/* ANİMASYON YOK, bilinçli — iki kez bedelini ödedik.
          `AnimatePresence mode="wait"` eski paneli çıkışı bitene kadar DOM'da
          tutuyordu: sekme seçili görünürken ekranda önceki sekmenin kartları
          duruyordu. Çıkışı kaldırınca da içerik motion'ın `initial → animate`
          adımına bağlı kaldı, yani animasyon herhangi bir sebeple koşmazsa
          panel GÖRÜNMEZ oluyor. Sekme değişimi zaten anlık olmalı; içeriğin
          görünürlüğünü bir animasyona bağlamanın karşılığı yok. */}
      {active && showCards && (
          <ul
            key={active.id}
            id="prompt-tab-panel"
            role={collapsed ? "group" : "tabpanel"}
            aria-label={active.label}
            // Dar alanda İKİ kart görünür, gerisi KAYDIRILIR. Eskiden
            // üçüncü ve dördüncü kart tamamen gizleniyordu: telefonda bir
            // sekmenin yarısı erişilemez kalıyordu. Kutu iki kart yüksekliğinde
            // sabit ve kendi içinde kayıyor; `overscroll-contain` sayfayı
            // peşinden sürüklemiyor.
            className="mx-auto mt-3 grid w-full max-w-2xl grid-cols-2 gap-2 short:mt-2 short:gap-1.5 @max-lg/chat:mt-2 @max-lg/chat:max-h-[8.75rem] @max-lg/chat:grid-cols-1 @max-lg/chat:gap-1.5 @max-lg/chat:overflow-y-auto @max-lg/chat:overflow-x-hidden @max-lg/chat:overscroll-contain"
          >
            {cards.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => onPick(p.text)}
                  className={cn(
                    "group/starter flex h-full w-full items-start gap-2.5 rounded-xl border border-border/60 bg-card px-3 py-2.5 text-left transition short:py-2 hover:border-brand/40 hover:bg-brand/[0.04] @max-lg/chat:gap-2 @max-lg/chat:py-2",
                    RING,
                  )}
                >
                  <span className="mt-px grid size-6 shrink-0 place-items-center rounded-lg bg-brand/10 text-brand-ink">
                    <HugeiconsIcon
                      icon={promptIcon(p.iconHint ?? active.iconHint)}
                      className="size-3.5"
                      strokeWidth={1.9}
                    />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[0.78125rem] font-semibold leading-tight text-foreground">
                      {p.title}
                    </span>
                    {/* İKİ SATIR, alçak ekranda bile. Bir ara `short:line-clamp-1`
                        vardı; yer kazandırıyordu ama Öneri Laboratuvarı aynı
                        istemi TAM yazdığı için kullanıcı iki yüzeyde iki farklı
                        metin görüyordu — aynı kartın iki ayrı şey vaat etmesi.
                        Katalogdaki en uzun öneri 130 karakter ve iki satıra
                        sığıyor; kaybedilen yükseklik ipucu satırından geri
                        alınıyor. `leading-[1.35]` üçüncü satırın sızmasını
                        engelliyor. */}
                    {/* Alçak pencerede açıklama TEK satıra iner. İki satır 12 öneri
                        için ölçülmüş bir karardı (en uzunu 92 karakter) ama o ölçü
                        yerin bol olduğunu varsayıyor; dizüstünde ikinci satır,
                        kart ızgarasının alt sırasını ekrandan çıkaran şeyin ta
                        kendisi. Başlık zaten öneriyi özetliyor, tam metin de
                        besteciye düşüyor. */}
                    <span className="mt-0.5 line-clamp-2 block text-[0.71875rem] leading-[1.35] text-muted-foreground [overflow-wrap:anywhere]">
                      <PromptText text={p.text} />
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
      )}

      {/* Kartın kırpılabilen metni ile besteciye düşen tam metin arasındaki
          sözleşme. Hover'a bağlı hiçbir bilgi yok, tek telafi bu cümle. */}
      <p className="mt-2 text-center text-[0.6875rem] leading-snug text-muted-foreground/80 short:hidden @max-lg/chat:hidden">
        {t("prompts.pickHint")}
      </p>
    </div>
  )
}
