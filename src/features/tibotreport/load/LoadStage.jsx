import "./load.css"
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import Idea01Icon from "@hugeicons/core-free-icons/Idea01Icon"
import Tick02Icon from "@hugeicons/core-free-icons/Tick02Icon"
import { ActionButton } from "@/components/common/ActionButton"
import { useLocale } from "@/hooks/useLocale"
import { BASE } from "../lib/rows"
import { monthOf } from "../lib/period"
import { waiting } from "../lib/pace"
import { monthsUntil } from "../lib/sync"
import { wordsFor } from "../lib/words"
import { startBooth } from "./booth"
import { useSmoothPercent } from "./useSmoothPercent"

const TIPS = [1, 2, 3, 4, 5]
const TIP_MS = 3600
const DONE_SHOWN = 4
const DAY_MS = 86_400_000

/**
 * Veri yokken ve gelirken tek sahne: önce tek düğme, basınca büyük yüzde ve yazıcıdan çıkan ay biletleri.
 * Biten ayın gerçek talep sayısı çipte yazar. Rapor hazır olunca `onEnd`.
 */
export function LoadStage({ jobs, done, problem, onStart, onEnd }) {
  const { t, locale } = useLocale()
  const words = useMemo(() => wordsFor(locale, t), [locale, t])
  const { pct, slow } = useSmoothPercent(jobs, done, onEnd)
  const [tip, setTip] = useState(0)
  const canvas = useRef(null)
  const idle = useMemo(() => waiting(monthsUntil(new Date()).map(([from]) => from)), [])
  const list = jobs ?? idle
  const live = useRef(null)
  const monthName = ({ key }) =>
    words.monthName(BASE, monthOf(BASE, Math.round((Date.parse(key) - Date.parse(BASE)) / DAY_MS)))
  const nameOf = (job) => {
    const name = monthName(job)
    // Arapçada kısa ay adı rakam: "4/2026".
    return `${name}${/^\d/.test(name) ? "/" : " "}${job.key.slice(0, 4)}`
  }
  useLayoutEffect(() => {
    live.current = {
      jobs: list,
      name: "Ticket",
      face: (job) => ({
        month: monthName(job),
        year: job.key.slice(0, 4),
        count: words.num(job.count),
        unit: t("tibotReport.requests"),
      }),
    }
  })
  useEffect(() => startBooth(canvas.current, () => live.current), [])
  useEffect(() => {
    if (!jobs) return
    const timer = setInterval(() => setTip((n) => n + 1), TIP_MS)
    return () => clearInterval(timer)
  }, [jobs === null]) // eslint-disable-line react-hooks/exhaustive-deps -- yalnız başlayınca kurulur

  const busy = list.filter((j) => j.state === "busy")
  const ready = list.filter((j) => j.state === "done")
  const now = done
    ? t("tibotReport.load.done")
    : slow
      ? t("tibotReport.load.slow")
      : busy.length
        ? t("tibotReport.load.now", { m: busy.map(nameOf).join(", ") })
        : t("tibotReport.load.connect")
  return (
    <section className="trl" data-done={(jobs && done) || undefined}>
      <canvas ref={canvas} className="trl-booth" aria-hidden="true" />
      {jobs ? (
        <div className="trl-text">
          <p className="trl-title">
            <i aria-hidden="true" />
            {t("tibotReport.loading")}
          </p>
          <div
            className="trl-number"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={pct}
            aria-label={t("tibotReport.loading")}
          >
            {words.pct(pct / 100)}
          </div>
          <p className="trl-now">{now}</p>
          <ul className="trl-jobs" aria-hidden="true">
            {[...busy, ...ready.slice(-DONE_SHOWN).reverse()].map((j) => (
              <li key={j.key} data-state={j.state}>
                <span className="trl-dot">
                  {j.state === "done" && <HugeiconsIcon icon={Tick02Icon} strokeWidth={3} />}
                </span>
                {nameOf(j)}
                {j.state === "done" && <b>{words.num(j.count)}</b>}
              </li>
            ))}
            <li>
              {t("tibotReport.load.months", {
                n: words.num(ready.length),
                m: words.num(list.length),
              })}
            </li>
          </ul>
          <p key={tip} className="trl-tip" aria-hidden="true">
            <HugeiconsIcon icon={Idea01Icon} strokeWidth={1.8} />
            {t(`tibotReport.load.tip.${TIPS[tip % TIPS.length]}`)}
          </p>
        </div>
      ) : (
        <div className="trl-text trl-start">
          <h2>{t("tibotReport.start.title")}</h2>
          <p role={problem ? "alert" : undefined}>
            {t(problem ? `tibotReport.problem.${problem}` : "tibotReport.start.body")}
          </p>
          <ActionButton tone="prominent" size="page" onClick={onStart}>
            {t(problem ? "tibotReport.error.retry" : "tibotReport.start.go")}
          </ActionButton>
        </div>
      )}
      <span className="trl-line" aria-hidden="true">
        <i style={{ scale: `${pct / 100} 1` }} />
      </span>
    </section>
  )
}
