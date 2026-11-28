import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronRight } from "@/freight/icons";
import { useLocale } from "@/hooks/useLocale";
import { formatNumber, formatCurrency } from "@/freight/lib/format";
import { vesselRoute } from "@/freight/routes";
import type { RealizedPLProjectRow } from "@/freight/lib/selectors/realizedPLTable";

/* Bölüm tonları. Tahmini marka paletine biner (`grad`, markanın kendi
 * durakları — hangi palet açıksa başlık şeridi onun kimliğini taşır);
 * Gerçekleşen yeşil kalır ki iki bölüm her palette birbirinden ayrılsın.
 * Gerçekleşen rampası tema tokenlarına değil beyaz/siyaha karışır: koyu
 * temada derin ucu derin kalsın, başlıktaki beyaz yazı okunsun. */
export const EST = {
  solid: "var(--series-projected)",
  grad: "linear-gradient(90deg, var(--accent-grad-1) 0%, var(--accent-grad-2) 60%, var(--accent-grad-3) 100%)",
  band: "color-mix(in oklab, var(--series-projected) 8%, transparent)",
  border: "color-mix(in oklab, var(--series-projected) 22%, transparent)",
};
export const REAL = {
  solid: "var(--series-realized)",
  grad: "linear-gradient(90deg, color-mix(in oklab, var(--series-realized) 62%, white) 0%, var(--series-realized) 55%, color-mix(in oklab, var(--series-realized) 74%, black) 100%)",
  band: "color-mix(in oklab, var(--series-realized) 8%, transparent)",
  border: "color-mix(in oklab, var(--series-realized) 22%, transparent)",
};
/* İşaretli para: success/destructive değil, P&L tokenları. */
export const POS = "var(--pl-pos)";
export const NEG = "var(--pl-neg)";
export const NEUTRAL = "var(--pl-neutral)";

export const usd = (v: number) => formatCurrency(v, "USD", { maximumFractionDigits: 0 });
export const tons = (v: number) => `${formatNumber(Math.round(v))} t`;
export const plColor = (v: number) => (v > 0 ? POS : v < 0 ? NEG : NEUTRAL);

export function sumRows(rows: RealizedPLProjectRow[]) {
  return rows.reduce(
    (a, r) => ({
      qty: a.qty + r.qtyTons,
      revenue: a.revenue + r.revenueUsd,
      pl: a.pl + r.plUsd,
    }),
    { qty: 0, revenue: 0, pl: 0 }
  );
}


/**
 * Bir ayın PROJE kırılımı: Tahmini ve Gerçekleşen bölümleri, her proje
 * okunaklı iki satırlık bir kart olarak.
 *
 * ⚠️ KENDİ DOSYASINDA, çünkü İKİ yüzey birden kullanıyor: fatura tarihli
 * tablonun ay panelinde (`RealizedPLDetailSheet`) ve BI sürümünün
 * panelindeki "Proje kırılımı" sekmesinde (`PowerBIPLDetailSheet`).
 * Kopyalansaydı iki panel zamanla ayrışır ve aynı ay iki farklı proje
 * listesi gösterirdi.
 */
export function PLProjectSections({
  projected,
  realized,
  onNavigate,
}: {
  projected: RealizedPLProjectRow[];
  realized: RealizedPLProjectRow[];
  /** Satıra basınca paneli kapatmak çağıranın işi. */
  onNavigate: () => void;
}) {
  const { t } = useLocale();
  const navigate = useNavigate();
  const go = (no: string) => {
    onNavigate();
    navigate(vesselRoute(no), { state: { focusProjectNo: no } });
  };
  return (
    <>
      <Section tone={EST} title={t("dash.rpl.projectedDetails")} count={projected.length} totals={sumRows(projected)}>
        {projected.map((r) => (
          <ProjectRow key={r.projectNo} row={r} tone={EST.solid} onPick={go} />
        ))}
      </Section>
      <Section tone={REAL} title={t("dash.rpl.realizedDetails")} count={realized.length} totals={sumRows(realized)}>
        {realized.map((r) => (
          <ProjectRow key={r.projectNo} row={r} tone={REAL.solid} onPick={go} />
        ))}
      </Section>
    </>
  );
}

/* ─────────── Building blocks ─────────── */

export function SummaryStat({
  label,
  value,
  color,
}: {
  label: string;
  value: string;
  color: string;
}) {
  return (
    <div
      className="rounded-xl bg-foreground/[0.025] px-3 py-2.5 min-w-0 border-l-[0.1875rem]"
      style={{ borderLeftColor: color }}
    >
      <div className="text-[0.625rem] uppercase tracking-wider text-muted-foreground truncate">
        {label}
      </div>
      <div
        className="text-[0.875rem] font-bold tabular-nums leading-tight truncate mt-1"
        style={{ color }}
        title={value}
      >
        {value}
      </div>
    </div>
  );
}

function Section({
  tone,
  title,
  count,
  totals,
  children,
}: {
  tone: { solid: string; grad: string; band: string; border: string };
  title: string;
  count: number;
  totals: { qty: number; revenue: number; pl: number };
  children: ReactNode;
}) {
  const { t } = useLocale();
  return (
    <div
      className="rounded-2xl overflow-hidden border"
      style={{ borderColor: tone.border }}
    >
      {/* Band header — brand-gradient strip (logo identity), white text */}
      <div
        className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-white"
        style={{ background: tone.grad }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span
            aria-hidden
            className="size-2 rounded-full shrink-0 bg-white/90"
          />
          <span className="text-[0.71875rem] font-bold uppercase tracking-wider truncate">
            {title}
          </span>
          <span className="text-[0.625rem] font-semibold text-white/75 tabular-nums">
            · {count}
          </span>
        </div>
        <span className="text-[0.875rem] font-bold tabular-nums shrink-0">
          {usd(totals.pl)}
        </span>
      </div>
      {/* Rows */}
      <div className="divide-y divide-border/40">{children}</div>
      {/* Footer totals */}
      <div className="flex items-center justify-between gap-3 px-3.5 py-2 bg-foreground/[0.03] text-[0.6875rem]">
        <span className="font-bold uppercase tracking-wider text-muted-foreground">
          {t("dash.rpl.total")}
        </span>
        <div className="flex items-center gap-4 tabular-nums text-muted-foreground">
          <span>{tons(totals.qty)}</span>
          <span>{usd(totals.revenue)}</span>
          <span className="font-bold" style={{ color: plColor(totals.pl) }}>
            {usd(totals.pl)}
          </span>
        </div>
      </div>
    </div>
  );
}

function ProjectRow({
  row,
  tone,
  onPick,
}: {
  row: RealizedPLProjectRow;
  tone: string;
  onPick: (projectNo: string) => void;
}) {
  const { t } = useLocale();
  return (
    <button
      type="button"
      onClick={() => onPick(row.projectNo)}
      className="w-full text-left px-3.5 py-2.5 hover:bg-foreground/[0.03] transition-colors group flex items-start gap-3"
    >
      <div className="min-w-0 flex-1">
        {/* Line 1 — code chip + segment */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span
            className="text-[0.625rem] font-semibold px-1.5 py-px rounded"
            style={{
              color: tone,
              // `${tone}14` hex-alpha no longer works now that `tone` is a
              // CSS var expression.
              background: `color-mix(in oklab, ${tone} 12%, transparent)`,
            }}
          >
            {row.projectNo}
          </span>
          {row.segment && (
            <span className="text-[0.59375rem] font-semibold uppercase tracking-wide text-foreground/70 bg-foreground/[0.06] border border-foreground/10 px-1.5 py-px rounded">
              {row.segment}
            </span>
          )}
        </div>
        {/* Line 2 — name + vessel */}
        <div className="text-[0.78125rem] font-semibold text-foreground leading-snug mt-1">
          {row.projectName}
          {row.vesselName && (
            <span className="font-normal text-muted-foreground">
              {" "}
              · ⚓ {row.vesselName}
            </span>
          )}
        </div>
        {/* Line 3 — qty + revenue stats */}
        <div className="mt-1.5 flex items-center gap-4 text-[0.65625rem] text-muted-foreground tabular-nums">
          <span>
            <span className="text-foreground/55">{t("dash.rpl.qtyShort")}</span>{" "}
            <span className="font-semibold text-foreground/80">
              {tons(row.qtyTons)}
            </span>
          </span>
          <span>
            <span className="text-foreground/55">{t("dash.rpl.revenueShort")}</span>{" "}
            <span className="font-semibold text-foreground/80">
              {usd(row.revenueUsd)}
            </span>
          </span>
        </div>
      </div>
      {/* Headline P&L */}
      <div className="shrink-0 text-right flex items-center gap-1">
        <div>
          <div className="text-[0.5625rem] uppercase tracking-wider text-muted-foreground/70">
            {t("dash.rpl.plShort")}
          </div>
          <div
            className="text-[0.875rem] font-bold tabular-nums leading-tight"
            style={{ color: plColor(row.plUsd) }}
          >
            {usd(row.plUsd)}
          </div>
        </div>
        <ChevronRight className="size-3.5 text-muted-foreground/40 group-hover:text-muted-foreground/80 transition-colors" />
      </div>
    </button>
  );
}
