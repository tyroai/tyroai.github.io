import { useCallback, useEffect, useRef, useState } from "react"
import { useNavigate } from "react-router-dom"
import { useReducedMotion } from "motion/react"
import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"
import { PageHeading } from "./PageHeading"
import { Timeline } from "./Timeline"
import { longDate, PAGE_SIZE } from "./changelogList"
import { reveal, usePaneLayout, usePhoneLayout } from "./layoutKit"
import { useChangelogView, useTimeline } from "./useChangelogView"
import { useScrollSpy } from "./useScrollSpy"
import { WhatsNewSide } from "./WhatsNewSide"
import { WhatsNewToolbar } from "./WhatsNewToolbar"

// İki bölmeli düzen (15rem panel + içerik) kabın bu enin (px) altında sığmaz.
const PANE_MIN = 872
// Dar düzen: ortada okuma eni. Geniş düzen: solda panel, sağda zaman çizgisi.
const NARROW_BOX =
  "mx-auto flex w-full max-w-3xl flex-col px-4 pb-12 pt-6 @2xl/whatsnew:px-6 @2xl/whatsnew:pb-16 @2xl/whatsnew:pt-10 [@media(max-height:500px)]:pt-4"
const WIDE_BOX = "mx-auto w-full max-w-[76rem] px-4 pb-10 pt-8 sm:px-6"

/**
 * YENİLİKLER (`/whats-new`) — tam liste. Pencere bir ÖZET, burası arşiv: kaşlı sayfa başlığı,
 * cevap-önce satırı ("son ziyaretinden bu yana N yenilik"), tür sekmeleri + arama, gün gün zaman
 * çizgisi. Geniş kapta solda panel (arama, tür süzgeci, ay dizini), dar kapta yapışkan araç çubuğu.
 * Durum ve türetmeler `useChangelogView`; ayrıntı ve kararlar: docs/features/yenilikler.md.
 *
 * ⚠️ SAYFAYI AÇMAK OKUNDU SAYILIR (sayaç sönsün); noktalar ise sayfa AÇILIRKEN okunan işarete göre.
 * ⚠️ "DAHA FAZLA GÖSTER", sayfalama değil: zaman akışında sayfa sınırı grubun ortasından geçerdi;
 * düğme kaç kayıt kaldığını yazar. Arama ve süzgeç tüm kayıtlarda çalışır.
 */
export function WhatsNewPage() {
  const { t, locale } = useLocale()
  const navigate = useNavigate()
  const reduce = useReducedMotion()
  const scroller = useRef(null)
  // Öğe durumda da tutulur: bölüm izleyici `ref` nesnesi değil öğeyi ister.
  const [scrollEl, setScrollEl] = useState(null)
  const bindScroller = useCallback((el) => {
    scroller.current = el
    setScrollEl(el)
  }, [])
  const searchRef = useRef(null)
  const pendingDay = useRef(null)
  const phone = usePhoneLayout(scroller)
  const wide = usePaneLayout(scroller, PANE_MIN)
  const view = useChangelogView()
  const timeline = useTimeline(view, locale)
  // Bugün/Dün etiketleri için gün, ziyaret boyunca sabit.
  const [today] = useState(() => new Date())
  const unread = view.unreadIds.size

  // Ay dizini: görünen gün gruplarını izler; etkin gün ayına çevrilir.
  const dayIds = timeline.groups.map((g) => `day-${g.date}`)
  const { active, hold, watchEnd } = useScrollSpy(scrollEl, dayIds, wide)
  const currentMonth = active ? `month-${active.slice(4, 11)}` : null
  const showMore = () => view.setLimit(timeline.effectiveLimit + PAGE_SIZE)
  // Henüz yüklenmemiş aya basılırsa kırpma o ayın ilk kaydından bir sayfa ötesine açılır, kaydırma
  // çizilince (efekt) yapılır.
  const jumpMonth = (month) => {
    if (!month) return
    hold(`month-${month.key}`)
    if (month.index >= timeline.effectiveLimit) {
      pendingDay.current = month.date
      view.setLimit(month.index + PAGE_SIZE)
      return
    }
    reveal(scroller.current, document.getElementById(`day-${month.date}`), !reduce)
  }
  useEffect(() => {
    const date = pendingDay.current
    const el = date ? document.getElementById(`day-${date}`) : null
    if (!el) return
    pendingDay.current = null
    reveal(scroller.current, el, false)
  }, [timeline.groups])

  // Cevap-önce: okunmamış varsa sayı, yoksa "hepsini gördün"; ilk ziyarette sayfanın tanımı.
  let answer = t("whatsNew.page.subtitle")
  if (unread > 0) answer = t("whatsNew.dialog.subtitle", { n: unread })
  else if (view.returning && view.latest)
    answer = t("whatsNew.page.upToDate", { date: longDate(view.latest.date, locale) })

  const clear = () => {
    view.setQuery("")
    view.setKind("all")
  }
  // Canlı bölge hep yerinde (sonradan eklenen bölgeyi ekran okuyucu kaçırır); süzgeç yokken yalnız okunur.
  const liveStatus = (
    <p
      role="status"
      className={cn(
        "px-1 pb-1 pt-2 text-xs text-muted-foreground",
        !timeline.filtered && "sr-only",
      )}
    >
      {timeline.total > 0
        ? t("whatsNew.results", { n: new Intl.NumberFormat(locale).format(timeline.total) })
        : ""}
    </p>
  )
  // Okunurken ya da okunamadığında liste yerine durum cümlesi: boş bir zaman çizgisi "aramanla
  // eşleşen kayıt yok" derdi, ve okunamayan liste "yenilik yok" değildir.
  const list = view.status !== "ready" ? (
    <p role="status" className="px-1 py-6 text-sm text-muted-foreground">
      {t(view.status === "error" ? "whatsNew.loadError" : "whatsNew.loading")}
    </p>
  ) : (
    <Timeline
      groups={timeline.groups}
      unreadIds={view.unreadIds}
      targetId={view.targetId}
      terms={timeline.terms}
      divider={timeline.divider}
      today={today}
      remaining={timeline.remaining}
      onMore={showMore}
      onClear={clear}
      onGo={navigate}
    />
  )

  return (
    // Dış kap kaydırır ve kap sorgusunun ölçüsüdür (sohbet rıhtımı açılınca daralır).
    <div
      ref={bindScroller}
      className="@container/whatsnew flex h-full min-h-0 w-full flex-col overflow-y-auto overflow-x-hidden"
    >
      <div className={wide ? WIDE_BOX : NARROW_BOX}>
        <PageHeading
          eyebrow={t("whatsNew.eyebrow")}
          title={t("whatsNew.title")}
          description={
            <span className={cn(unread > 0 && "font-medium text-foreground")}>{answer}</span>
          }
          className={wide ? "mb-4" : undefined}
        />
        {wide ? (
          <div className="grid grid-cols-[15rem_minmax(0,1fr)] gap-10">
            <aside className="sticky top-0 self-start pt-4">
              <WhatsNewSide
                kind={view.kind}
                onKind={view.setKind}
                counts={timeline.counts}
                isAdmin={view.isAdmin}
                query={view.query}
                onQuery={view.setQuery}
                inputRef={searchRef}
                months={timeline.months}
                currentMonth={currentMonth}
                onMonth={jumpMonth}
              />
            </aside>
            <div className="min-w-0 max-w-[52rem] pt-4 [--day-top:1rem]">
              {liveStatus}
              {list}
            </div>
          </div>
        ) : (
          <>
            <WhatsNewToolbar
              kind={view.kind}
              onKind={view.setKind}
              counts={timeline.counts}
              isAdmin={view.isAdmin}
              phone={phone}
              query={view.query}
              onQuery={view.setQuery}
            />
            {liveStatus}
            {list}
          </>
        )}
      </div>
      {/* Bekçi kaydırıcının en sonunda: yalnız sayfanın dibine inilince görünür (ay dizini izleyicisi). */}
      {wide ? <div ref={watchEnd} aria-hidden="true" className="h-px shrink-0" /> : null}
    </div>
  )
}
