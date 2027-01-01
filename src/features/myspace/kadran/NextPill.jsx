import { useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import CheckmarkCircle02Icon from "@hugeicons/core-free-icons/CheckmarkCircle02Icon"
import Moon02Icon from "@hugeicons/core-free-icons/Moon02Icon"
import Target02Icon from "@hugeicons/core-free-icons/Target02Icon"
import Video01Icon from "@hugeicons/core-free-icons/Video01Icon"
import { useLocale } from "@/hooks/useLocale"
import { getDateTimeFormat } from "@/lib/intl-cache"
import { hhmm, nowGroup } from "./lib/dayModel"
import { clock, durText, firstOn, workdayAhead } from "./lib/kadranText"
import { itemAct } from "./lib/meetPhase"
import { DoneMark } from "./panel/DoneMark"
import { InviteAnswer } from "./panel/InviteAnswer"
import { LiveRing } from "./LiveRing"
import { PillName, PillShell } from "./PillShell"
import { SkipFocus } from "./SkipFocus"
import { TyroPill } from "./TyroPill"

const WEEKDAY = { weekday: "long" }

const ICON = {
  meet: Video01Icon,
  focus: Target02Icon,
  task: CheckmarkCircle02Icon,
  trip: Video01Icon,
}

/**
 * "Sıradaki" kapsülü (kadranın altında; sohbet çubuğunun ikizi: aynı boy, aynı cam): süren ya da
 * sıradaki iş, ne zaman olduğu ve tek eylemi — davette Yanıtla; toplantıda evreye göre Hazırlan
 * (15 dakikadan önce) ya da Katıl (siyah cam, 15 dakika kala ve sürerken); görevde Tamamla. Gün bittiyse yarının ilk
 * toplantısı ve Hazırlan (bu akşamdan hazırlık).
 */
export function NextPill({
  model,
  real,
  actual = real,
  events,
  actions,
  picked = null,
  pinned = Boolean(picked),
  onUnpick,
  eventOf,
}) {
  const { t, locale } = useLocale()
  // Çakışan işlerde hangi sayfa (1/2…): grup değişince (yeni iş, saat ilerledi) başa döner.
  const [page, setPage] = useState({ key: "", i: 0 })
  // Kadranda üstüne gelinen ya da dokunulan iş: kapsül onu gösterir — saat aralığı, ad, eylem;
  // dokunulduysa (`pinned`) × Sıradaki'ye döner. TYRO noktası (öneri) kendi kapsülüyle.
  if (picked && "at" in picked)
    return <TyroPill x={picked} pinned={pinned} actions={actions} onUnpick={onUnpick} t={t} />
  // Takvim kaydı olan işte ayrıntı toplantı önizlemesinde; yoksa adın ipucunda.
  const nameTip = (x) => (eventOf?.(x) ? null : x)
  if (picked)
    return (
      <PickedPill
        x={picked}
        pinned={pinned}
        actual={actual}
        actions={actions}
        onUnpick={onUnpick}
        eventOf={eventOf}
        nameTip={nameTip}
        t={t}
      />
    )
  const group = nowGroup(model, real)
  const key = group.map((x) => x.id).join("|")
  const at = page.key === key ? Math.min(page.i, group.length - 1) : 0
  const n = group[at] ?? null
  const turn = (step) => setPage({ key, i: (at + step + group.length) % group.length })
  // Saatli iş kalmadı ama bugün bitecek görev var: ilki, Tamamla ile.
  // Hafta sonu "Bugün teslim" yok: kapsül sıradaki iş gününü söyler.
  const task = !n && !model.weekend && model.items.find((x) => x.kind === "task" && !x.done)
  if (task)
    return (
      <PillShell x={task} data-kind="task">
        <span className="kd-ibox" data-kind="task">
          <HugeiconsIcon icon={CheckmarkCircle02Icon} strokeWidth={1.8} aria-hidden="true" />
        </span>
        <PillName x={task}>
          <span className="kd-next-t">
            <span className="kd-next-k">{t("kadran.next.task")}</span>
            <span className="kd-next-n" data-private="">
              {task.title}
            </span>
          </span>
        </PillName>
        <button
          type="button"
          className="kd-primary kd-press"
          onClick={() => actions.complete(task)}
        >
          {t("kadran.act.done")}
        </button>
      </PillShell>
    )
  if (!n) {
    const today = new Date()
    const target = workdayAhead(today)
    const first = firstOn(events, target)?.[0]
    // Yarın değilse (Cuma akşamı, hafta sonu) günün adı: "Pazartesi 09:00 · …".
    const away = target.getTime() - new Date(today).setHours(0, 0, 0, 0) > 864e5
    const dayName = away ? getDateTimeFormat(locale, WEEKDAY).format(target) : null
    return (
      <div className="kd-next" data-kind="done">
        <span className="kd-ibox" data-kind="done">
          <HugeiconsIcon icon={Moon02Icon} strokeWidth={1.8} aria-hidden="true" />
        </span>
        <span className="kd-next-t">
          <span className="kd-next-k">
            {t(model.weekend ? "kadran.next.weekend" : "kadran.next.done")}
          </span>
          <span className="kd-next-n">
            {first
              ? dayName
                ? t("kadran.next.onDay", {
                    day: dayName,
                    time: clock(first.start),
                    title: first.subject,
                  })
                : t("kadran.next.tomorrow", { time: clock(first.start), title: first.subject })
              : dayName
                ? t("kadran.next.freeOn", { day: dayName })
                : t("kadran.next.free")}
          </span>
        </span>
        {/* Gün bitti: yarının ilk toplantısına bu akşamdan hazırlan (toplantı penceresinin yolu). */}
        {first && (
          <button
            type="button"
            className="kd-primary kd-press"
            onClick={() => actions.prepareEvent(first)}
          >
            {t("kadran.act.prepare")}
          </button>
        )}
      </div>
    )
  }
  // Kadran çevrilmişse göreli süreler (o saate göre "40 dk kaldı") yanıltır: saat aralığı ve işin
  // GERÇEK durumu (Bitti · Sürüyor · … sonra) yazılır; çevrilmemişse Şimdi / Sıradaki.
  const scrubbed = real !== actual
  const on = n.kind !== "task" && n.start <= real
  // Süren işte simgenin yerinde kalan süre halkası (çubuk eni aynı); bilgi satırı saat aralığını yazar.
  const ring = on && !scrubbed && n.end > real
  const when = on
    ? t("kadran.next.left", { dur: durText(t, n.end - real) })
    : t("kadran.next.in", { dur: durText(t, n.start - real) })
  return (
    <PillShell x={n} eventOf={eventOf} data-kind={n.kind}>
      {ring ? (
        <LiveRing x={n} now={real} t={t} />
      ) : (
        <span className="kd-ibox" data-kind={n.invite ? "invite" : n.kind}>
          <HugeiconsIcon icon={ICON[n.kind]} strokeWidth={1.8} aria-hidden="true" />
        </span>
      )}
      <PillName x={nameTip(n)}>
        <span className="kd-next-t">
          <span className="kd-next-row">
            {scrubbed ? (
              <Kicker x={n} actual={actual} t={t} />
            ) : (
              <span className="kd-next-k num">
                {t(on ? "kadran.next.now" : "kadran.next.label")} · {hhmm(n.start)}
                {ring ? (
                  <>–{hhmm(n.end)}</>
                ) : (
                  <>
                    {" "}
                    · <b>{when}</b>
                  </>
                )}
              </span>
            )}
            {group.length > 1 && <Pager at={at} count={group.length} onTurn={turn} t={t} />}
          </span>
          <span className="kd-next-n" data-private="">
            {n.title}
          </span>
        </span>
      </PillName>
      <PillAction x={n} actual={actual} actions={actions} t={t} />
    </PillShell>
  )
}

/** Saat aralığı ve işin gerçek durumu: "10:00–10:30 · Bitti", "· Sürüyor · 12 dk kaldı", "· 2 sa sonra". */
function Kicker({ x, actual, t }) {
  if (x.kind === "task") return <span className="kd-next-k">{t("kadran.next.task")}</span>
  const state =
    actual >= x.end
      ? t("kadran.next.ended")
      : actual >= x.start
        ? `${t("kadran.next.live")} · ${t("kadran.next.left", { dur: durText(t, x.end - actual) })}`
        : t("kadran.next.in", { dur: durText(t, x.start - actual) })
  return (
    <span className="kd-next-k num">
      {hhmm(x.start)}–{hhmm(x.end)} · <b>{state}</b>
    </span>
  )
}

/** Çakışan işler arasında ‹ 1/2 › (bilgi satırının sonunda; ad tam eni kullanır): oklar sırayla dolaşır. */
function Pager({ at, count, onTurn, t }) {
  return (
    <span className="kd-pager" role="group" aria-label={t("kadran.next.pages", { n: count })}>
      <button
        type="button"
        className="kd-pager-b kd-press"
        aria-label={t("kadran.next.prev")}
        onClick={() => onTurn(-1)}
      >
        <HugeiconsIcon icon={ArrowLeft01Icon} strokeWidth={2} aria-hidden="true" />
      </button>
      <span className="kd-pager-n num" aria-live="polite">
        {at + 1}/{count}
      </span>
      <button
        type="button"
        className="kd-pager-b kd-press"
        aria-label={t("kadran.next.next")}
        onClick={() => onTurn(1)}
      >
        <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} aria-hidden="true" />
      </button>
    </span>
  )
}

/**
 * Kapsülün tek ana eylemi, siyah kapsül (prototip): Yanıtla · Katıl · Hazırlan · Özet · Tamamla —
 * gerçek saate göre (`itemAct`): bitmiş davette Yanıtla yok, çevrilmiş kadranda biten toplantıya Katıl yok.
 */
function PillAction({ x, actual, actions, t }) {
  // Tamamlanmış görev: düğme yerine yeşil "Tamamlandı" (kadranda üstüne gelince / dokununca).
  if (x.kind === "task" && x.done) return <DoneMark t={t} />
  // TYRO'nun odak önerisi (kesik mor çubuk): Ekle (onay kartıyla).
  if (x.prop)
    return (
      <>
        <SkipFocus actions={actions} t={t} />
        <button type="button" className="kd-primary kd-press" onClick={actions.addFocus}>
          {t("kadran.act.add")}
        </button>
      </>
    )
  const act = itemAct(x, actual)
  if (act === "answer") return <InviteAnswer item={x} onAnswer={actions.answer} primary />
  const run =
    act === "join"
      ? [() => actions.join(x), "kadran.act.join"]
      : act === "prepare"
        ? [() => actions.prepare(x), "kadran.act.prepare"]
        : act === "summary"
          ? [() => actions.summary(x), "calendar.summary"]
          : act === "done"
            ? [() => actions.complete(x), "kadran.act.done"]
            : null
  if (!run) return null
  return (
    <button type="button" className="kd-primary kd-press" onClick={run[0]}>
      {t(run[1])}
    </button>
  )
}

/** Seçilen iş: saat aralığı, gerçek durumu ve ad; yuvarlak cam × Sıradaki'ye döner. */
function PickedPill({ x, pinned, actual, actions, onUnpick, eventOf, nameTip, t }) {
  return (
    <PillShell
      key={x.id}
      x={x}
      eventOf={eventOf}
      data-kind={x.kind}
      data-picked={pinned ? "" : undefined}
    >
      <span className="kd-ibox" data-kind={x.invite ? "invite" : x.kind}>
        <HugeiconsIcon icon={ICON[x.kind] ?? Video01Icon} strokeWidth={1.8} aria-hidden="true" />
      </span>
      <PillName x={nameTip(x)}>
        <span className="kd-next-t">
          <Kicker x={x} actual={actual} t={t} />
          <span className="kd-next-n" data-private="">
            {x.title}
          </span>
        </span>
      </PillName>
      {/* Odak önerisinde × "istemiyorum" (PillAction'da); ikinci × olmaz. */}
      {pinned && !x.prop && (
        <button
          type="button"
          className="kd-x kd-press"
          aria-label={t("kadran.next.unpick")}
          title={t("kadran.next.unpick")}
          onClick={onUnpick}
        >
          <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} aria-hidden="true" />
        </button>
      )}
      <PillAction x={x} actual={actual} actions={actions} t={t} />
    </PillShell>
  )
}
