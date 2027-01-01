import { Suspense, lazy } from "react"
import { useMascotSettings } from "@/hooks/useOrbStyle"
import { usePalette } from "@/hooks/usePalette"
import { pick } from "../entryText"
import { counterText, formatCardDate } from "./pager"
import { TitleTooltip } from "./TitleTooltip"
import "./PalantirCard.css"


const MascotOrb = lazy(() => import("@/components/brand/mascot/MascotOrb"))

export function PalantirCard({
  t,
  locale,
  entries,
  entry,
  index,
  isUnread,
  active,
  preview = false,
  onSelect,
  onOpenAll,
  onGo,
  onMinimize,
}) {
  const { palette } = usePalette()
  const mascot = useMascotSettings()
  const title = pick(entry.title, locale)
  const body = pick(entry.body, locale)
  const tag = locale === "ar" ? "en" : locale
  const n = entries.length

  return (
    <div className="wn-palantir-scope">
      <article
        className="tyro-release"
        data-active={active ? "true" : undefined}
        aria-label={t("whatsNew.title")}
        aria-roledescription="carousel"
        onKeyDown={(event) => {
          if (n > 1 && (event.key === "ArrowLeft" || event.key === "ArrowRight")) {
            event.preventDefault()
            onSelect((index + (event.key === "ArrowRight" ? 1 : -1) + n) % n)
          }
        }}
      >
        <header className="tr-top">
          <button
            type="button"
            className="tr-label"
            onClick={onOpenAll}
            aria-label={t("whatsNew.seeAll")}
          >
            <span className="tr-dot" aria-hidden="true" />
            {t("whatsNew.card.eyebrow").toLocaleUpperCase(tag)}
          </button>
          <div className="tr-controls">
            <span className="tr-count">{counterText(index, n)}</span>
            {onMinimize && (
              <button
                type="button"
                className="tr-icon"
                onClick={onMinimize}
                aria-label={t("whatsNew.card.minimize")}
              >
                <span className="tr-window-icon tr-minimize" aria-hidden="true" />
              </button>
            )}
          </div>
        </header>

        <div className="tr-content">
          <div className="tr-art">
            <div className="tr-orb" aria-hidden="true">
              {
}
              <Suspense
                fallback={
                  <span
                    aria-hidden="true"
                    className="block w-full"
                    style={{ aspectRatio: "440 / 470" }}
                  />
                }
              >
                <MascotOrb
                  decorative
                  state="orbiting"
                  expression={mascot.expression}
                  paletteId={palette}
                  mesh={mascot.mesh}
                  meshIntensity={mascot.meshIntensity}
                  meshSpread={mascot.meshSpread}
                  glow={mascot.glow}
                  gloss={mascot.gloss}
                  speed={mascot.speed}
                  blink={mascot.blink}
                  followPointer={false}
                  motion={!preview}
                  size={240}
                />
              </Suspense>
            </div>
            {n > 1 && (
              <>
                <button
                  type="button"
                  className="tr-carousel tr-prev"
                  onClick={() => onSelect((index - 1 + n) % n)}
                  aria-label={t("whatsNew.card.prev")}
                >
                  <span aria-hidden="true">‹</span>
                </button>
                <button
                  type="button"
                  className="tr-carousel tr-forward"
                  onClick={() => onSelect((index + 1) % n)}
                  aria-label={t("whatsNew.card.next")}
                >
                  <span aria-hidden="true">›</span>
                </button>
              </>
            )}
          </div>

          <div className="tr-body">
            <div className="tr-copy" aria-live="polite" aria-atomic="true">
              <span className="sr-only">{t("whatsNew.card.pageAria", { i: index + 1 })}</span>
              <div className="tr-heading">
                <div className="tr-meta">
                  <span className="tr-tag" lang={locale}>
                    {t(`whatsNew.kind.${entry.kind}`).toLocaleUpperCase(tag)}
                  </span>
                  <span className="tr-caption">
                    <time dateTime={entry.date}>{formatCardDate(entry.date, locale)}</time>
                    {isUnread && <span className="tr-unread" aria-hidden="true" />}
                  </span>
                </div>
                {
}
                <TitleTooltip label={title}>
                  <button
                    type="button"
                    className="tr-titlebtn"
                    onClick={() => onGo(`/whats-new#${entry.id}`)}
                    aria-label={`${t("whatsNew.title")}: ${title}`}
                  >
                    <h3 className="tr-title">{title}</h3>
                  </button>
                </TitleTooltip>
              </div>
              <p className="tr-description">{body}</p>
            </div>

            <button
              type="button"
              className="tr-cta"
              onClick={() => (entry.to ? onGo(entry.to) : onOpenAll())}
              aria-label={`${t("whatsNew.card.discover")}: ${title}`}
            >
              <span>{t("whatsNew.card.discover")}</span>
              <span className="tr-arrow" aria-hidden="true">↗</span>
            </button>
          </div>
        </div>
      </article>
    </div>
  )
}
