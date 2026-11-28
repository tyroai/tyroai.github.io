import { Fragment, useMemo, useState } from "react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { HugeiconsIcon } from "@hugeicons/react"
import ArrowDown01Icon from "@hugeicons/core-free-icons/ArrowDown01Icon"
import { useLocale } from "@/hooks/useLocale"
import { useNavigate } from "react-router-dom"
import { useLeaveForms } from "@/hooks/useLeaveForms"
import { getDateTimeFormat, pluralKey } from "@/lib/intl-cache"
import { hhmm } from "../lib/dayModel"
import { clock, durText, tomorrowFirst, tomorrowTasks } from "../lib/kadranText"
import { noteItems, ozetFacts } from "../lib/ozetFacts"
import { FlowRow } from "./FlowRow"
import { KadranAsk } from "./KadranAsk"
import { NoteList, SugList } from "./OzetLists"
import { useMeetingRecaps } from "./useMeetingRecaps"
import { useMoreNotes } from "./useMoreNotes"
import { SuggestChips } from "./SuggestChips"

const MARK = "\u0000"

/**
 * ÖZET — günün tek cümlesi ve hemen işe yarayanlar: süren ya da sıradaki iş, ilk çakışma, kalan
 * toplantı · teslim · odak (dokunulabilir: kadranda o türün işleri öne çıkar, dokununca Akış o türle
 * açılır), mesai sonrası toplantılar, TYRO'nun önerileri ve notları (iki ayrı hap, ikisi de kapalı
 * başlar; biri açılınca öteki kapanır, açınca sayfa kaymaz). Altında "Sıradaki" iki satır (gün
 * bittiyse yarının ilkleri), öneri çipleri ve TYRO'ya sor.
 */
const FORM_DAY = { day: "numeric", month: "short" }

// Özetin ilk cümlesinde işin adı yazılmaz (ürün sahibi): türü noktalı hap olarak ("● 1 toplantın").
const oneKind = (x) => (["focus", "trip", "task"].includes(x.kind) ? x.kind : "meet")

export function OzetView({
  model,
  ctx,
  onHighlight,
  onKind,
  actions,
  env,
  overdue,
  eventOf,
  justDone = null,
}) {
  const { t, locale } = useLocale()
  const { now, scrubbing } = ctx
  const reduce = useReducedMotion()
  const f = useMemo(() => ozetFacts(model, now, scrubbing), [model, now, scrubbing])
  const sugs = model.tyro
  const [open, setOpen] = useState(null)
  const count = (kind, n) => t(pluralKey(`kadran.count.${kind}`, locale, n), { n })
  const forms = useLeaveForms()
  const navigate = useNavigate()
  const more = useMoreNotes({
    model,
    real: ctx.real,
    nowMs: env?.now ?? 0,
    env,
    leaves: forms.leaves,
    actions,
    navigate,
  })
  // Bugün biten toplantılardan Copilot özeti gerçekten olanlar: "N toplantı özetin var", açılınca Özet.
  const recaps = useMeetingRecaps(model, eventOf, ctx.real)
  const recapNotes = recaps.map((x) => ({
    id: `r:${x.id}`,
    kind: "meet",
    title: x.title,
    meta: `${hhmm(x.start)}–${hhmm(x.end)}`,
    ids: [x.id],
    acts: [{ label: t("calendar.summary"), run: () => actions.summary(x) }],
  }))
  const notes = useMemo(() => {
    const day = getDateTimeFormat(locale, FORM_DAY)
    const formMeta = (f) =>
      t("kadran.note.formMeta", {
        range:
          f.start.toDateString() === f.end.toDateString()
            ? day.format(f.start)
            : `${day.format(f.start)} – ${day.format(f.end)}`,
      })
    const base = noteItems(
      model,
      overdue,
      (k, n) => t(pluralKey(`kadran.count.${k}`, locale, n), { n }),
      ctx.real,
      forms.due,
      formMeta,
      more.skipInvites,
    )
    // Sıra: zamana bağlı olanlar önce (izin öncesi, talep haberi, çakışma, davet), sonra takip ve
    // posta, sonra form ve gecikenler; uzun onay ve haftanın özeti sonda.
    const invite = base.filter((x) => x.id === "n:invite")
    const rest = base.filter((x) => x.id !== "n:invite")
    return [...more.top, ...invite, ...more.mid, ...rest, ...more.end]
  }, [model, overdue, t, locale, ctx.real, forms.due, more])
  // Açık liste boşaldıysa (öneri yapıldı, not okundu) kapanır.
  const shown =
    open === "tyro" && !sugs.length
      ? null
      : open === "not" && !notes.length
        ? null
        : open === "recap" && !recaps.length
          ? null
          : open
  const tok = (kind, list, label) => (
    <button
      type="button"
      className="kd-tok"
      data-kind={kind}
      onPointerEnter={() => onHighlight(list.map((x) => x.id))}
      onPointerLeave={() => onHighlight(null)}
      onFocus={() => onHighlight(list.map((x) => x.id))}
      onBlur={() => onHighlight(null)}
      onClick={() => onKind(kind)}
    >
      {label}
    </button>
  )
  const hap = (which, kind, label) => (
    <button
      type="button"
      className="kd-tok kd-tok-x"
      data-kind={kind}
      aria-expanded={shown === which}
      onClick={() => setOpen((o) => (o === which ? null : which))}
    >
      {label}
      <HugeiconsIcon
        icon={ArrowDown01Icon}
        strokeWidth={2}
        aria-hidden="true"
        className="kd-tok-chev"
      />
    </button>
  )
  // Cümle sözlükten; yer tutucuların yerine düğme ve kalın yazı (dile göre dizilir).
  const say = (key, parts) => {
    const vars = Object.fromEntries(Object.keys(parts).map((k) => [k, `${MARK}${k}${MARK}`]))
    const bits = t(key, vars).split(MARK)
    return bits.map((p, i) => {
      // Kısaltılmış adın "…"sından sonra cümle noktası yazılmaz ("Değerlendirme…." olmasın).
      const prev = i > 0 && i % 2 === 0 ? parts[bits[i - 1]] : null
      const cut = typeof prev?.props?.children === "string" && prev.props.children.endsWith("…")
      return <Fragment key={i}>{i % 2 ? parts[p] : cut ? p.replace(/^\./, "") : p}</Fragment>
    })
  }
  const list = (nodes) => {
    if (nodes.length < 2) return nodes[0] ?? null
    const fmt = new Intl.ListFormat(locale, { type: "conjunction" })
    let i = 0
    return fmt
      .formatToParts(nodes.map((_, k) => String(k)))
      .map((p) =>
        p.type === "element" ? <Fragment key={i++}>{nodes[Number(p.value)]}</Fragment> : p.value,
      )
  }

  const n = f.n
  const lead = scrubbing
    ? say("kadran.say.scrub", { time: <b className="num">{hhmm(now)}</b> })
    : f.eod
      ? say("kadran.say.eod", { meets: <b>{count("meetDone", f.doneMeets.length)}</b> })
      : !n
        ? t("kadran.say.empty")
        : n.kind !== "task" && n.start <= now
          ? say("kadran.say.nowKind", {
              tok: tok(oneKind(n), [n], t(`kadran.say.one.${oneKind(n)}`)),
              dur: durText(t, n.end - now),
            })
          : say("kadran.say.nextKind", {
              dur: <b>{durText(t, n.start - now)}</b>,
              tok: tok(oneKind(n), [n], t(`kadran.say.one.${oneKind(n)}`)),
            })
  // Cümlenin başındaki iş "Kalanında"ya bir daha sayılmaz.
  const later = (list) => list.filter((x) => x.id !== n?.id)
  const rest = [
    later(f.meets).length && tok("meet", later(f.meets), count("meet", later(f.meets).length)),
    later(f.tasks).length && tok("task", later(f.tasks), count("task", later(f.tasks).length)),
    later(f.focus).length && tok("focus", later(f.focus), count("focus", later(f.focus).length)),
  ].filter(Boolean)
  const tyroSay =
    sugs.length && notes.length
      ? say("kadran.say.both", {
          sugs: hap("tyro", "tyro", count("sug", sugs.length)),
          notes: hap("not", "accent", count("note", notes.length)),
        })
      : sugs.length
        ? say("kadran.say.sugs", { sugs: hap("tyro", "tyro", count("sug", sugs.length)) })
        : notes.length
          ? say("kadran.say.notes", { notes: hap("not", "accent", count("note", notes.length)) })
          : null

  const up = model.items
    .filter(
      (x) =>
        x.id === justDone?.id || (!x.done && x.end > now && !(x.kind === "task" && x.start < now)),
    )
    .slice(0, shown ? 1 : 2)
  const tomorrow =
    !up.length || f.eod ? (tomorrowFirst(env.ctx.cal?.events, ctx.date) ?? []).slice(0, 2) : null
  // Yarına teslimli görevler de (sesli nottan ya da To Do'dan eklenen): toplantıların altında.
  const dueTomorrow = tomorrow ? tomorrowTasks(env.ctx.board?.tasks, ctx.date) : []

  return (
    <div className="kd-ozet">
      <div className="kd-ozet-body">
        <p className="kd-say">
          {lead}
          {f.clashAt !== null && !scrubbing && (
            <span className="kd-say-warn">
              {" "}
              {say(f.clashAt <= now ? "kadran.say.clashNow" : "kadran.say.clash", {
                time: hhmm(f.clashAt),
                tok: tok(
                  "meet",
                  model.items.filter((x) => f.clash.includes(x.id)),
                  count("meet", 2),
                ),
              })}
            </span>
          )}
          {rest.length > 0 && (
            <> {say(n && !f.eod ? "kadran.say.rest" : "kadran.say.open", { list: list(rest) })}</>
          )}
          {f.night.length > 0 && (
            <>
              {" "}
              {say("kadran.say.night", {
                tok: tok("meet", f.night, count("meet", f.night.length)),
              })}
            </>
          )}
          {tyroSay && <> {tyroSay}</>}
          {recaps.length > 0 && !scrubbing && (
            <>
              {" "}
              {say("kadran.say.recaps", {
                recaps: hap("recap", "meet", count("recap", recaps.length)),
              })}
            </>
          )}
        </p>
        {/* Hap açılınca liste boyu kayarak açılır (220 ms); öteki hapa geçince yerine geçer. */}
        <AnimatePresence initial={false} mode="popLayout">
          {shown && (
            <motion.div
              key={shown}
              className="kd-hap-list"
              initial={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
              animate={reduce ? { opacity: 1 } : { opacity: 1, height: "auto" }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
              transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
            >
              {shown === "tyro" ? (
                <SugList items={sugs} actions={actions} onHighlight={onHighlight} />
              ) : shown === "recap" ? (
                <NoteList items={recapNotes} onHighlight={onHighlight} />
              ) : (
                <NoteList
                  items={notes}
                  onHighlight={onHighlight}
                  onAnswer={actions.answer}
                  onHanded={forms.markSent}
                />
              )}
            </motion.div>
          )}
        </AnimatePresence>
        {tomorrow ? (
          (tomorrow.length > 0 || dueTomorrow.length > 0) && (
            <div className="kd-up">
              <span className="kd-eyebrow">{t("kadran.up.tomorrow")}</span>
              <ol className="kd-rail kd-rail-c">
                {tomorrow.map((e) => (
                  <li key={e.id} className="kd-row" data-kind="meet">
                    <span className="kd-tm num">
                      {clock(e.start)}
                      <span>{clock(e.end)}</span>
                    </span>
                    <span className="kd-node" aria-hidden="true" />
                    <span className="kd-main">
                      <b data-private="">{e.subject}</b>
                      <span>{e.location || (e.isOnlineMeeting ? "Teams" : "")}</span>
                    </span>
                  </li>
                ))}
                {dueTomorrow.slice(0, 3).map((x) => (
                  <li key={x.id} className="kd-row" data-kind="task">
                    <span className="kd-tm">{t("kadran.up.due")}</span>
                    <span className="kd-node" aria-hidden="true" />
                    <span className="kd-main">
                      <b data-private="">{x.title}</b>
                      <span>{t("kadran.up.todo")}</span>
                    </span>
                  </li>
                ))}
              </ol>
              {dueTomorrow.length > 3 && (
                <span className="kd-up-more">
                  {t("kadran.up.more", { n: dueTomorrow.length - 3 })}
                </span>
              )}
            </div>
          )
        ) : (
          <div className="kd-up">
            <span className="kd-eyebrow">
              {t(scrubbing ? "kadran.up.after" : "kadran.up.next")}
            </span>
            <ol className="kd-rail kd-rail-c">
              {up.map((x) => (
                <FlowRow
                  key={x.id}
                  item={x}
                  now={now}
                  real={ctx.real}
                  actions={actions}
                  onHighlight={onHighlight}
                  event={eventOf(x)}
                  leaving={justDone?.out && x.id === justDone.id}
                  startOnly
                />
              ))}
            </ol>
          </div>
        )}
      </div>
      <div className="kd-ozet-chat">
        <SuggestChips model={model} actions={actions} env={env} />
        <KadranAsk ask={actions.askBox} />
      </div>
    </div>
  )
}
