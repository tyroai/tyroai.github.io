import type { EmOverviewModel } from "@/freight/hooks/useEmOverview";
import type { ReactNode } from "react";
import { formatNumber } from "@/freight/lib/format";
import { groupMonthDetailBySegment, type RealizedPLMonthDetail, type RealizedPLProjectRow } from "@/freight/lib/selectors/realizedPLTable";
import { monthInsight } from "./model";
import { EoSheet, Kpis, ProjectRow, Section, TyroNote } from "./sheet";
import { useEoLocale as useLocale } from "./strings";

/**
 * Ay dökümü: bütçe, tahmin ve gerçekleşen MC; segment kırılımı; o ayın tahmini ve gerçekleşen
 * projeleri. Veri E.M Bakış'ın ay dökümüyle aynı seçiciden gelir (`buildMonthDetail`, `vm.detailMonth`).
 * `override` verilirse (Power BI sürümü) döküm ve kapanış oradan gelir; `notice` doluyken (yükleniyor,
 * hata) panel açık durur ve içerik yerine o yazılır, `source` alt başlığa eklenir.
 */
export interface MonthSheetOverride {
  open: boolean;
  monthLabel: string;
  detail: RealizedPLMonthDetail | null;
  onClose: () => void;
  notice?: ReactNode;
  source?: string;
}

export function MonthSheet({ vm, usd, override }: { vm: EmOverviewModel; usd: (v: number) => string; override?: MonthSheetOverride }) {
  const { t } = useLocale();
  const detail = override ? override.detail : vm.detailMonth;
  const isOpen = override ? override.open : detail !== null;
  const notice = override?.notice;
  const total = (rows: RealizedPLProjectRow[]) => rows.reduce((s, r) => s + r.plUsd, 0);
  const proj = detail ? total(detail.projected) : 0;
  const real = detail ? total(detail.realized) : 0;
  const budget = detail?.monthBudgetUsd ?? 0;
  const segments = detail ? groupMonthDetailBySegment(detail) : [];
  const tons = (v: number) => `${formatNumber(Math.round(v))} t`;
  const list = (rows: RealizedPLProjectRow[], signedTone: boolean) =>
    rows.map((r) => (
      <ProjectRow
        key={r.projectNo}
        projectNo={r.projectNo}
        segment={r.segment}
        name={r.projectName}
        vessel={r.vesselName}
        meta={`${t("dash.rpl.qtyShort")} ${tons(r.qtyTons)} · ${t("dash.rpl.revenueShort")} ${usd(r.revenueUsd)}`}
        amount={usd(r.plUsd)}
        tone={r.plUsd < 0 ? "neg" : signedTone && r.plUsd > 0 ? "pos" : undefined}
      />
    ));
  return (
    <EoSheet
      open={isOpen}
      onOpenChange={(o) => !o && (override ? override.onClose() : vm.setDetailMonth(null))}
      title={`${detail?.monthLabel ?? override?.monthLabel ?? ""} · ${t("dash.rpl.detailTitle")}`}
      subtitle={
        [
          detail && !notice ? t("dash.rpl.detailSub", { count: new Set([...detail.projected, ...detail.realized].map((r) => r.projectNo)).size }) : null,
          override?.source,
        ]
          .filter(Boolean)
          .join(" · ") || undefined
      }
      size="lg"
    >
      {notice}
      {detail && !notice && (
        <>
          <Kpis
            items={[
              { label: t("dash.rpl.budget"), value: usd(budget) },
              { label: t("dash.rpl.projPL"), value: usd(proj) },
              { label: t("dash.rpl.realPL"), value: usd(real), tone: real < 0 ? "neg" : "accent" },
              { label: t("eo.table.ratio"), value: budget > 0 ? t("eo.pct", { v: formatNumber((real / budget) * 100, 1) }) : "—" },
            ]}
          />
          <TyroNote
            insights={[
              monthInsight(
                {
                  month: detail.monthLabel,
                  budget,
                  forecast: proj,
                  realized: real,
                  top: [...segments].sort((a, b) => b.realPLUsd - a.realPLUsd).map((s) => ({ name: s.segment || t("dash.rpl.noSegment"), usd: s.realPLUsd }))[0],
                },
                usd,
              ),
            ]}
          />
          {segments.length > 0 && (
            <Section title={t("dash.rpl.segments")} count={segments.length}>
              <table className="eo-table" style={{ minWidth: 0 }}>
                <thead>
                  <tr>
                    <th>{t("dash.rpl.segment")}</th>
                    <th>{t("dash.rpl.projPL")}</th>
                    <th>{t("dash.rpl.realPL")}</th>
                  </tr>
                </thead>
                <tbody>
                  {segments.map((s) => (
                    <tr key={s.segment || "-"} style={{ cursor: "default" }}>
                      <td>
                        {s.segment || t("dash.rpl.noSegment")} <span className="eo-tag">{s.projectCount}</span>
                      </td>
                      <td>{usd(s.projPLUsd)}</td>
                      <td className={s.realPLUsd < 0 ? "eo-neg" : s.realPLUsd > 0 ? "eo-pos" : undefined}>{usd(s.realPLUsd)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Section>
          )}
          <Section title={t("dash.rpl.projectedDetails")} count={detail.projected.length} aside={usd(proj)} tone="plan">
            {list(detail.projected, false)}
          </Section>
          <Section title={t("dash.rpl.realizedDetails")} count={detail.realized.length} aside={usd(real)} tone="real">
            {list(detail.realized, true)}
          </Section>
        </>
      )}
    </EoSheet>
  );
}
