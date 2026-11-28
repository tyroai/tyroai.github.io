import * as React from "react";
import { formatCompactCurrency, formatCurrency } from "@/freight/lib/format";
import { hasPeriodBudget, type PnlCenterNode } from "@/freight/lib/selectors/fixedCostsPnl";
import type { BudgetWindow } from "@/freight/lib/dataverse/budgetCosts";
import { getNumberLocale } from "@/lib/numberLocale";
import { dailySpend, elapsedPct, statusOf } from "./model";
import { useEfcLocale } from "./strings";

/** Kutunun yüksekliği 11rem (efc.css); iç ölçüler ondan türer, ekran yoğunluğuyla birlikte ölçeklenir. */
const BOX_REM = 11;

/**
 * Dönem içinde harcama: gerçekleşen basamaklı çizgi, bütçe temposu düz çizgi (dönem sonunda dönem
 * bütçesine varır), planlanan bugünden dönem sonuna kesik çizgi. Çizim kutunun gerçek pikseliyle
 * yapılır (yazı ölçeklenmez); imleç ya da ok tuşları bir günü seçer ve o günün rakamlarını gösterir.
 */
export function SpendChart({ center, win, todayIso }: { center: PnlCenterNode; win: BudgetWindow; todayIso: string }) {
  const { t } = useEfcLocale();
  const [box, setBox] = React.useState<HTMLDivElement | null>(null);
  const [size, setSize] = React.useState({ w: 0, h: 0 });
  const [picked, setPicked] = React.useState<number | null>(null);
  React.useEffect(() => {
    if (!box) return;
    const observer = new ResizeObserver(([entry]) =>
      setSize({ w: entry.contentRect.width, h: entry.contentRect.height }),
    );
    observer.observe(box);
    return () => observer.disconnect();
  }, [box]);

  const daily = React.useMemo(() => dailySpend(center, win.from, win.to), [center, win.from, win.to]);
  const days = daily.length;
  const budgeted = hasPeriodBudget(center.periodBudgetUsd);
  const elapsed = elapsedPct(win.from, win.to, todayIso);
  const todayDay = elapsed === null ? null : Math.round((elapsed / 100) * days);
  const endDay = todayDay ?? days;
  const total = daily[days - 1]?.cum ?? 0;
  const max = Math.max(center.periodBudgetUsd, center.actualUsd + center.projectedUsd, total, 1) * 1.08;
  const top = max / 1.08;

  const rem = size.h / BOX_REM;
  const left = 2.75 * rem;
  const base = size.h - 1.375 * rem;
  const x = (day: number) => left + (day / days) * (size.w - left);
  const y = (value: number) => base - (value / max) * (base - 0.5 * rem);
  const cumAt = (day: number) => daily[Math.min(day, endDay) - 1]?.cum ?? 0;
  const stroke = statusOf(center, center.hasActual) === "nobudget" ? "var(--efc-neg)" : "var(--efc-accent)";

  let path = `M${x(0)} ${y(0)}`;
  for (const d of daily) if (d.count > 0 && d.day <= endDay) path += `H${x(d.day)}V${y(d.cum)}`;
  path += `H${x(endDay)}`;

  const dayFmt = new Intl.DateTimeFormat(getNumberLocale(), { day: "numeric", month: "short", timeZone: "UTC" });
  const label = (iso: string) => dayFmt.format(new Date(`${iso}T00:00:00Z`));
  // Dar kutuda beş etiket birbirine girer; üçe iner.
  const marks = (size.w < 26 * rem ? [0, 0.5, 1] : [0, 0.25, 0.5, 0.75, 1]).map((pos) => Math.max(1, Math.round(pos * days)));
  const hit = picked === null ? null : daily[picked - 1];

  const pick = (clientX: number, target: Element) => {
    const rect = target.getBoundingClientRect();
    const day = Math.round(((clientX - rect.left - left) / (rect.width - left)) * days);
    setPicked(Math.max(1, Math.min(days, day)));
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") return setPicked(null);
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    setPicked((prev) => Math.max(1, Math.min(days, (prev ?? endDay) + step)));
  };

  return (
    <>
      <div
        ref={setBox}
        className="efc-chartbox"
        tabIndex={0}
        role="group"
        aria-label={t("efc.c.chartAria")}
        onPointerMove={(e) => pick(e.clientX, e.currentTarget)}
        onPointerDown={(e) => pick(e.clientX, e.currentTarget)}
        onPointerLeave={() => setPicked(null)}
        onBlur={() => setPicked(null)}
        onKeyDown={onKeyDown}
      >
        {size.w > 0 && (
          <svg className="efc-chart" width={size.w} height={size.h} aria-hidden="true">
            {[0, top / 2, top].map((tick) => (
              <g key={tick}>
                <line x1={left} x2={size.w} y1={y(tick)} y2={y(tick)} stroke="var(--efc-line)" />
                <text x={left - 0.5 * rem} y={y(tick)} dy="0.32em" textAnchor="end">
                  {formatCompactCurrency(tick)}
                </text>
              </g>
            ))}
            {budgeted && (
              <line x1={x(0)} y1={y(0)} x2={x(days)} y2={y(center.periodBudgetUsd)} stroke="var(--efc-plan)" strokeWidth={2} />
            )}
            {center.projectedUsd > 0 && endDay < days && (
              <line
                x1={x(endDay)}
                y1={y(center.actualUsd)}
                x2={x(days)}
                y2={y(center.actualUsd + center.projectedUsd)}
                stroke="var(--efc-accent)"
                strokeWidth={2}
                strokeDasharray="4 5"
              />
            )}
            <path d={path} fill="none" stroke={stroke} strokeWidth={2.5} strokeLinejoin="round" />
            {todayDay !== null && (
              <line x1={x(todayDay)} x2={x(todayDay)} y1={0.5 * rem} y2={base} stroke="var(--foreground)" strokeDasharray="2 4" opacity={0.3} />
            )}
            {hit ? (
              <>
                <line x1={x(hit.day)} x2={x(hit.day)} y1={0.5 * rem} y2={base} stroke="var(--efc-line2)" />
                {budgeted && <circle cx={x(hit.day)} cy={y((center.periodBudgetUsd * hit.day) / days)} r={3.5} fill="var(--card)" stroke="var(--efc-plan)" strokeWidth={2} />}
                {hit.day <= endDay && <circle cx={x(hit.day)} cy={y(cumAt(hit.day))} r={4.5} fill="var(--card)" stroke={stroke} strokeWidth={2.5} />}
              </>
            ) : (
              <circle cx={x(endDay)} cy={y(cumAt(endDay))} r={4} fill={stroke} />
            )}
            {marks.map((day, i) => (
              <text key={i} x={x(i === 0 ? 0 : day)} y={size.h - 0.25 * rem} textAnchor={i === 0 ? "start" : i === marks.length - 1 ? "end" : "middle"}>
                {label(daily[day - 1].iso)}
              </text>
            ))}
          </svg>
        )}
        {hit && (
          <div
            className="efc-tip"
            role="status"
            style={x(hit.day) < size.w * 0.6 ? { left: x(hit.day) + 0.75 * rem } : { right: size.w - x(hit.day) + 0.75 * rem }}
          >
            <b>{label(hit.iso)}</b>
            <dl>
              <dt>{t("efc.c.tipCum")}</dt>
              <dd className="efc-num">{hit.day <= endDay ? formatCurrency(cumAt(hit.day)) : "—"}</dd>
              {budgeted && (
                <>
                  <dt>{t("efc.c.budgetPace")}</dt>
                  <dd className="efc-num">{formatCurrency((center.periodBudgetUsd * hit.day) / days)}</dd>
                </>
              )}
              {hit.count > 0 && (
                <>
                  <dt>{t("efc.c.tipDay", { n: hit.count })}</dt>
                  <dd className="efc-num">{formatCurrency(hit.amount)}</dd>
                </>
              )}
            </dl>
          </div>
        )}
      </div>
      <div className="efc-legend">
        <span>
          <i data-k={stroke === "var(--efc-neg)" ? "over" : "actual"} />
          {t("efc.legend.actual")}
        </span>
        {center.projectedUsd > 0 && (
          <span>
            <i data-k="projected" />
            {t("efc.legend.projected")}
          </span>
        )}
        {budgeted && (
          <span>
            <i data-k="plan" />
            {t("efc.c.budgetLine", { amount: formatCurrency(center.periodBudgetUsd) })}
          </span>
        )}
      </div>
    </>
  );
}
