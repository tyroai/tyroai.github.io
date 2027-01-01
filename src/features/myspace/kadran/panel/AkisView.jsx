import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { useLocale } from "@/hooks/useLocale"
import { FlowRow } from "./FlowRow"
import { NoteList } from "./OzetLists"
import { useKadranNotes } from "./useKadranNotes"
import "./akis.css"

const FILTERS = ["all", "tyro", "meet", "focus", "task"]
const kindOf = (x) => ("at" in x ? "tyro" : x.kind === "trip" ? "meet" : x.kind)

/**
 * AKIŞ — günün saat rayı: geçmiş katlı ("N geçmiş"), şimdi çizgisi, sıradakiler; TYRO'nun önerileri
 * kendi saatinde, saati olmayan notları (Özet'in "N notu"yla aynı liste, `useKadranNotes`) rayın
 * başında kendi bölümünde (Tümü ve TYRO'da). Çiplerle tür filtresi (Tümü · TYRO · Toplantı · Odak · Görev): Akış sekmesinin
 * altından açılarak gelir, seçili tür beyaz başparmakla kayar. Kadranda dokunulan iş seçili gelir
 * ve görünür kaydırılır.
 */
export function AkisView({
  model,
  ctx,
  filter,
  setFilter,
  picked,
  actions,
  onHighlight,
  eventOf,
  env,
  overdue,
}) {
  const { t } = useLocale()
  const now = ctx.now
  const { notes, forms } = useKadranNotes({ model, ctx, env, actions, overdue, eventOf })
  const showNotes = (filter === "all" || filter === "tyro") && notes.length > 0
  const [showPast, setShowPast] = useState(false)
  // TYRO'nun odak notu, aynı öneri halkada çubuk olarak (`prop`) zaten varken ikinci satır olmaz.
  const all = useMemo(() => {
    const prop = model.items.some((x) => x.prop && x.kind === "focus")
    return [...model.items, ...model.tyro.filter((a) => !(prop && a.act?.type === "addFocus"))]
      .map((x) => ({ x, at: "at" in x ? x.at : x.start, end: "at" in x ? x.at : x.end }))
      .sort((a, b) => a.at - b.at)
  }, [model])
  const rows = useMemo(
    () => (filter === "all" ? all : all.filter(({ x }) => kindOf(x) === filter)),
    [all, filter],
  )
  // Çipte türün sayısı (prototip: "Tümü 13").
  // Tamamlanan görev listede kalır (üstü çizili) ama sayılmaz: "Görev 3" bir tamamlanınca 2.
  const counts = useMemo(() => {
    const c = { all: 0 }
    for (const { x } of all) {
      if (x.kind === "task" && x.done) continue
      c.all += 1
      c[kindOf(x)] = (c[kindOf(x)] ?? 0) + 1
    }
    // Notlar TYRO'nun: Tümü ve TYRO çipinde sayılır.
    c.all += notes.length
    c.tyro = (c.tyro ?? 0) + notes.length
    return c
  }, [all, notes.length])
  // Bitmemiş görev saati geçse de geçmişe katlanmaz: hâlâ yapılacak (gecikmiş).
  const gone = (r) => r.end <= now && r.x.id !== picked && !(r.x.kind === "task" && !r.x.done)
  const past = rows.filter(gone)
  const live = rows.filter((r) => !gone(r))
  const list = useRef(null)
  // Seçili türün altında kayan beyaz başparmak (Özet · Akış şeridindeki gibi).
  const chips = useRef(null)
  const thumb = useRef(null)
  const placed = useRef(false)
  useLayoutEffect(() => {
    const on = chips.current?.querySelector('[aria-pressed="true"]')
    const th = thumb.current
    if (!on || !th) return
    th.style.transition = placed.current && !ctx.reduce ? "" : "none"
    th.style.width = `${on.offsetWidth}px`
    th.style.transform = `translateX(${on.offsetLeft}px)`
    placed.current = true
  }, [filter, counts, t, ctx.reduce])
  useEffect(() => {
    if (!picked) return
    list.current
      ?.querySelector(`[data-id="${CSS.escape(picked)}"]`)
      ?.scrollIntoView({ block: "nearest", behavior: ctx.reduce ? "auto" : "smooth" })
  }, [picked, ctx.reduce])
  return (
    <div className="kd-akis">
      <div ref={chips} className="kd-fchips" role="group" aria-label={t("kadran.filter")}>
        <span ref={thumb} className="kd-fchips-thumb" aria-hidden="true" />
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            className="kd-fchip kd-press"
            aria-pressed={filter === f}
            data-kind={f}
            onClick={() => setFilter(f)}
          >
            {t(`kadran.filter.${f}`)}
            <span className="kd-fchip-n num">{counts[f] ?? 0}</span>
          </button>
        ))}
      </div>
      <ol ref={list} className="kd-rail">
        {showNotes && (
          <li className="kd-akis-notes">
            <span className="kd-eyebrow">{t("kadran.akis.notes")}</span>
            <NoteList
              items={notes}
              onHighlight={onHighlight}
              onAnswer={actions.answer}
              onHanded={forms.markSent}
            />
          </li>
        )}
        {past.length > 0 && (
          <li className="kd-past">
            <button
              type="button"
              className="kd-past-b"
              aria-expanded={showPast}
              onClick={() => setShowPast((v) => !v)}
            >
              {t("kadran.past", { n: past.length })}
            </button>
          </li>
        )}
        {showPast &&
          past.map(({ x }) => (
            <FlowRow
              key={x.id}
              item={x}
              now={now}
              real={ctx.real}
              real={ctx.real}
              actions={actions}
              onHighlight={onHighlight}
              past
            />
          ))}
        {live.map(({ x }, i) => (
          <FlowRowWithNow
            key={x.id}
            first={i === 0 && !ctx.scrubbing}
            item={x}
            now={now}
            real={ctx.real}
            actions={actions}
            onHighlight={onHighlight}
            picked={x.id === picked}
            event={"at" in x ? null : eventOf(x)}
            t={t}
          />
        ))}
        {/* Gün bitince (hepsi geçmişte) ray boş kalmasın: şimdi çizgisi ve tek satır. */}
        {rows.length > 0 && !live.length && (
          <>
            <li className="kd-nowline" aria-hidden="true">
              <span>{t("kadran.now")}</span>
            </li>
            <li className="kd-empty">{t("kadran.doneFlow")}</li>
          </>
        )}
        {!rows.length && !showNotes && <li className="kd-empty">{t("kadran.emptyFlow")}</li>}
      </ol>
    </div>
  )
}

function FlowRowWithNow({ first, t, ...props }) {
  return (
    <>
      {first && (
        <li className="kd-nowline" aria-hidden="true">
          <span>{t("kadran.now")}</span>
        </li>
      )}
      <FlowRow {...props} />
    </>
  )
}
