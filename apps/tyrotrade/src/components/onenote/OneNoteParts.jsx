import { useEffect, useRef, useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import LockKeyIcon from "@hugeicons/core-free-icons/LockKeyIcon"
import Note01Icon from "@hugeicons/core-free-icons/Note01Icon"
import Search01Icon from "@hugeicons/core-free-icons/Search01Icon"
import { Skeleton } from "@/components/ui/skeleton"
import { useLocale } from "@/hooks/useLocale"
import { STATUS } from "@/lib/graph"
import { getDateTimeFormat } from "@/lib/intl-cache"
import { failureKind } from "@/lib/onenote/onenoteErrors"
import { crumbOf } from "@/lib/onenote/onenotePages"
import { cn } from "@/lib/utils"

/**
 * OneNote panelinin parçaları (`OneNotePopover` toplar): durum kartı, yükleme iskeleti, "uzun sürüyor" ipucu,
 * listenin sonu (sonsuz kaydırma), not listesi, arama kutusu ve hepsini duruma göre seçen `PanelBody`.
 */

const OPTS_TIME = { hour: "2-digit", minute: "2-digit" }
const OPTS_DAY = { day: "numeric", month: "short" }
const OPTS_YEAR = { day: "numeric", month: "short", year: "numeric" }

/** Bugün saat, bu yıl gün-ay, daha eskisi yıllı. */
function stampOf(date, locale) {
  if (!date) return ""
  const now = new Date()
  if (date.toDateString() === now.toDateString()) return getDateTimeFormat(locale, OPTS_TIME).format(date)
  const opts = date.getFullYear() === now.getFullYear() ? OPTS_DAY : OPTS_YEAR
  return getDateTimeFormat(locale, opts).format(date)
}

function State({ icon, title, body, detail, action, onAction }) {
  return (
    <div className="px-6 py-8 text-center">
      <HugeiconsIcon icon={icon} className="mx-auto mb-2 size-7 text-muted-foreground/40" strokeWidth={1.5} />
      <p className="text-[0.78125rem] font-medium text-foreground/80">{title}</p>
      {body && <p className="mt-1 text-[0.6875rem] leading-relaxed text-muted-foreground">{body}</p>}
      {detail && (
        <p className="mt-2 select-text font-mono text-[0.625rem] text-muted-foreground/70">{detail}</p>
      )}
      {action && (
        <button
          type="button"
          onClick={onAction}
          className="mt-3 rounded-full bg-muted px-3.5 py-1.5 text-[0.75rem] font-medium text-foreground transition hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {action}
        </button>
      )}
    </div>
  )
}

/** Yükleme uzayınca bir satır ipucu: iskelet tek başına "takıldı mı?" dedirtir. */
function SlowHint({ delay = 4000 }) {
  const { t } = useLocale()
  const [late, setLate] = useState(false)
  useEffect(() => {
    const id = setTimeout(() => setLate(true), delay)
    return () => clearTimeout(id)
  }, [delay])
  if (!late) return null
  return (
    <p role="status" className="px-6 pb-4 pt-1 text-center text-[0.6875rem] text-muted-foreground">
      {t("onenote.slow")}
    </p>
  )
}

/**
 * Listenin sonu: büyük hesapta notlar PARÇA PARÇA gelir. Satır görünür olunca (kaydırınca, ya da liste paneli
 * doldurmuyorsa hemen) sıradaki parçayı ister; düğme klavye ve gözlemcisiz tarayıcı için aynı işi yapar.
 * Gözlemci her parçadan sonra yeniden kurulur (`count`): yeni parçadan sonra da görünür kalıyorsa gözlemci tek
 * başına bir daha tetiklenmezdi. Hata varsa kendiliğinden denenmez (istek yağmuru olmasın), düğme dener.
 */
function MoreRow({ hasMore, loading, error, count, onMore }) {
  const { t } = useLocale()
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    if (!hasMore || loading || error || !el || typeof IntersectionObserver === "undefined") return undefined
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) onMore()
      },
      { rootMargin: "160px" },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [hasMore, loading, error, count, onMore])
  const button =
    "rounded-full bg-muted px-3 py-1 text-[0.6875rem] font-medium text-foreground transition hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
  return (
    <div ref={ref} role="status" className="px-4 pb-3 pt-1 text-center text-[0.6875rem] text-muted-foreground">
      {loading ? (
        t("onenote.more.loading")
      ) : error ? (
        <>
          <p className="mb-1.5">{t("onenote.more.error")}</p>
          <button type="button" onClick={onMore} className={button}>
            {t("onenote.retry")}
          </button>
        </>
      ) : (
        <button type="button" onClick={onMore} className={button}>
          {t("onenote.more")}
        </button>
      )}
    </div>
  )
}

function Rows() {
  return (
    <div className="space-y-1 p-2" aria-hidden="true">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="space-y-1.5 rounded-lg px-2 py-2">
          <Skeleton className="h-3.5 w-3/5" />
          <Skeleton className="h-3 w-2/5" />
        </div>
      ))}
    </div>
  )
}

function NoteList({ shown, locale, onOpen }) {
  const { t } = useLocale()
  return (
    <ul className="p-1.5">
      {shown.map((page) => (
        <li key={page.id}>
          <button
            type="button"
            onClick={() => onOpen(page)}
            className="flex min-h-11 w-full min-w-0 flex-col items-start gap-0.5 rounded-lg px-2.5 py-2 text-start outline-none transition-colors hover:bg-foreground/[0.04] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
          >
            <span
              dir="auto"
              className={cn(
                "w-full truncate text-[0.8125rem] font-medium leading-tight",
                !page.title && "italic text-muted-foreground",
              )}
            >
              {page.title || t("onenote.untitled")}
            </span>
            <span dir="auto" className="w-full truncate text-[0.6875rem] text-muted-foreground">
              {[stampOf(page.edited, locale), crumbOf(page)].filter(Boolean).join(" · ")}
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}

/**
 * Arama kutusu: yazarken YÜKLÜ notlar anında süzülür (başlık + defter · bölüm); Enter ya da "Ara" bütün
 * notlarda başlık araması yapar (sunucuda; sayfa içindeki metin aranmaz). `submitted` doluysa sonuç başlığı ve
 * Temizle görünür.
 */
export function SearchBar({ query, onQuery, onSubmit, canSubmit, submitted, onClear }) {
  const { t } = useLocale()
  return (
    <div className="px-3 pb-2">
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault()
          onSubmit()
        }}
        className="relative"
      >
        <HugeiconsIcon
          icon={Search01Icon}
          className="pointer-events-none absolute start-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
          strokeWidth={1.8}
        />
        <input
          type="search"
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          placeholder={t("onenote.panel.search")}
          aria-label={t("onenote.panel.search")}
          enterKeyHint="search"
          className={cn(
            "h-8 w-full rounded-lg border border-input bg-background ps-8 text-[0.8125rem] outline-none focus-visible:ring-2 focus-visible:ring-ring",
            canSubmit ? "pe-14" : "pe-2",
          )}
        />
        {canSubmit && (
          <button
            type="submit"
            className="absolute end-1 top-1/2 inline-flex h-6 -translate-y-1/2 items-center rounded-md bg-primary px-2 text-[0.6875rem] font-semibold text-primary-foreground outline-none transition hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring"
          >
            {t("onenote.search.go")}
          </button>
        )}
      </form>
      {submitted && (
        <div className="mt-1.5 flex items-center justify-between gap-2 text-[0.6875rem] text-muted-foreground">
          <span dir="auto" className="min-w-0 truncate">
            {t("onenote.search.results", { q: submitted })}
          </span>
          <button
            type="button"
            onClick={onClear}
            className="shrink-0 rounded px-1.5 py-0.5 font-medium text-foreground/80 hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {t("onenote.search.clear")}
          </button>
        </div>
      )}
    </div>
  )
}

/**
 * Panelin gövdesi: gösterilen liste (`view`: son notlar ya da arama sonuçları) duruma göre iskelet · izin ·
 * hata (neden ve kod) · boş · eşleşme yok · liste; parça parça geliyorsa altında listenin sonu satırı.
 * Arama sürerken (bölümler tek tek taranıyor, henüz eşleşen yok) "yok" denmez, iskelet kalır.
 */
export function PanelBody({
  view,
  shown,
  searching,
  submitted,
  canSearch,
  locale,
  onConnect,
  onOpenPage,
  onSearchAll,
}) {
  const { t } = useLocale()
  let body
  if (view.status === "loading") {
    body = (
      <>
        <Rows />
        <SlowHint />
      </>
    )
  } else if (view.status === STATUS.denied || view.status === STATUS.unauthenticated) {
    body = (
      <State
        icon={LockKeyIcon}
        title={t("onenote.denied")}
        body={t("onenote.connectHint")}
        action={t("onenote.connect")}
        onAction={onConnect}
      />
    )
  } else if (view.status !== STATUS.ready) {
    // Neden belli: hesap büyük · OneDrive · yoğunluk; kod ekranda kalır (ekran görüntüsüyle iletilir).
    const kind = failureKind(view.detail)
    body = (
      <State
        icon={Note01Icon}
        title={t("onenote.error")}
        body={kind === "other" ? undefined : t(`onenote.error.${kind}`)}
        detail={view.detail ? t("onenote.error.detail", { detail: view.detail }) : undefined}
        action={t("onenote.retry")}
        onAction={view.refresh}
      />
    )
  } else if (!view.pages.length) {
    body =
      searching && view.hasMore ? (
        <Rows />
      ) : (
        <State
          icon={searching ? Search01Icon : Note01Icon}
          title={searching ? t("onenote.search.none", { q: submitted }) : t("onenote.empty")}
          body={searching ? t("onenote.search.hint") : undefined}
        />
      )
  } else if (!shown.length) {
    // Yüklü notlarda yok: bütün notlarda aramak tek dokunuş.
    body = (
      <State
        icon={Search01Icon}
        title={t("onenote.noMatch")}
        action={!searching && canSearch ? t("onenote.search.all") : undefined}
        onAction={onSearchAll}
      />
    )
  } else {
    body = <NoteList shown={shown} locale={locale} onOpen={onOpenPage} />
  }
  if (view.status === STATUS.ready && (view.hasMore || view.moreError))
    body = (
      <>
        {body}
        <MoreRow
          hasMore={view.hasMore}
          loading={view.loadingMore}
          error={view.moreError}
          count={view.pages.length}
          onMore={view.loadMore}
        />
      </>
    )
  return body
}
