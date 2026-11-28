import { Link } from "react-router-dom";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { EmOverviewModel } from "@/freight/hooks/useEmOverview";
import { formatDate } from "@/freight/lib/format";
import { vesselRoute } from "@/freight/routes";
import type { VesselExposure, VoyageAmount } from "./model";
import { Chevron, usePct, type ListKind } from "./parts";
import { EoSheet, Kpis, TyroNote } from "./sheet";
import { useEoLocale as useLocale } from "./strings";
import type { EnergyOverviewViewModel, VoyageList } from "./useEnergyOverviewModel";

/** Tıklanan kartın merkezi, pencere merkezine göre (px): pencere o yönden büyür. */
export interface Origin {
  x: number;
  y: number;
}
export type DetailState = ({ kind: ListKind } | { vessel: string }) & { origin?: Origin };

const TEXT: Record<ListKind, { title: string; sub: string; loading: string; failed: string; empty: string; insight: string }> = {
  dem: { title: "ov.demurrage.tab.demurrage", sub: "ov.demurrage.subtitle", loading: "ov.demurrage.computing", failed: "ov.demurrage.failed", empty: "ov.demurrage.empty", insight: "detRatio" },
  det: { title: "ov.demurrage.tab.detention", sub: "ov.detention.subtitle", loading: "ov.detention.loading", failed: "ov.detention.failed", empty: "ov.detention.empty", insight: "detRatio" },
  pay: { title: "ov.pending.title", sub: "ov.pending.subtitle", loading: "eo.list.loading", failed: "eo.list.error", empty: "ov.pending.empty", insight: "payTop" },
};

/** Sefer listesinin dökümü: özet, TYRO notu ve Sefer Takibi'ne açılan satırlar. */
function ListDetail({ kind, list, m }: { kind: ListKind; list: VoyageList; m: EnergyOverviewViewModel }) {
  const { t } = useLocale();
  const pct = usePct();
  const text = TEXT[kind];
  const refresh = list.refresh && (
    <button type="button" className="eo-ghost" style={{ marginTop: "0.875rem" }} disabled={list.busy} onClick={list.refresh}>
      {t(list.busy ? "eo.list.loading" : "eo.detail.refresh")}
    </button>
  );
  if (list.state !== "ready" || list.rows.length === 0) {
    return (
      <>
        <p className="eo-note" style={{ marginTop: 0 }}>
          {t(list.state === "loading" ? text.loading : list.state === "error" ? text.failed : text.empty)}
        </p>
        {list.state !== "loading" && refresh}
      </>
    );
  }
  const rows = list.rows;
  const top = rows.reduce((a, b) => (b.usd > a.usd ? b : a));
  const top3 = [...rows].sort((a, b) => b.usd - a.usd).slice(0, 3).reduce((s, r) => s + r.usd, 0);
  const insight = m.insights.find((x) => x.id === text.insight);
  // Faturalı kısım — detention'da her satırda, demurajda yalnız gemi planı notundan tahmini tutar
  // taşıyan satırda (tamamı faturalı demuraj satırı fiş sayısı ve tarihiyle kalır).
  const billedMeta = (r: VoyageAmount) =>
    (r.billedUsd ?? 0) >= r.usd ? t("ov.detention.billedAll") : r.billedUsd ? t("ov.detention.billedPart", { v: m.usd(r.billedUsd) }) : t("eo.detail.unbilled");
  const meta = (r: VoyageAmount) =>
    kind === "dem"
      ? (r.estimatedUsd ?? 0) >= 1
        ? [billedMeta(r)]
        : [r.lines ? t("eo.detail.lines", { n: r.lines }) : "", r.date ? formatDate(r.date) : ""]
      : kind === "det"
        ? [billedMeta(r)]
        : [r.days != null ? t("ov.pending.docDays", { n: r.days }) : ""];
  return (
    <>
      <Kpis
        items={[
          { label: t("eo.detail.total"), value: m.usd(list.total) },
          { label: t("ov.common.voyage"), value: String(list.count) },
          { label: t("eo.detail.top"), value: top.label || top.projectNo },
          { label: t("eo.detail.top3"), value: pct(top3, list.total) },
        ]}
      />
      <TyroNote insights={[insight]} />
      {rows.map((r) => (
        <Link key={r.projectNo} to={vesselRoute(r.projectNo)} state={{ focusProjectNo: r.projectNo }} className="eo-rowlink">
          <div className="eo-sp">
            <b style={{ fontWeight: 600 }}>{r.label || t("ov.common.noVessel")}</b>
            <span className="eo-sm">{[r.projectNo, ...meta(r)].filter(Boolean).join(" · ")}</span>
            {r.usd > 0 && (
              <div className="eo-meter" data-tone={kind === "pay" ? "ink" : undefined}>
                <i style={{ width: `${(r.usd / top.usd) * 100}%` }} />
              </div>
            )}
          </div>
          <div className="eo-amt">{r.usd > 0 ? m.usd(r.usd) : "—"}</div>
          <Chevron />
        </Link>
      ))}
      {refresh}
    </>
  );
}

function VesselDetail({ v, m }: { v: VesselExposure; m: EnergyOverviewViewModel }) {
  const { t } = useLocale();
  const cell = (key: string, usd: number) => ({ label: t(key), value: usd ? m.usd(usd) : "—" });
  return (
    <>
      <Kpis
        items={[
          cell("ov.demurrage.tab.demurrage", v.demUsd),
          cell("ov.demurrage.tab.detention", v.detUsd),
          cell("eo.vessels.pay", v.payUsd),
          { label: t("eo.detail.total"), value: m.usd(v.totalUsd) },
        ]}
      />
      <div className="eo-stack" style={{ height: "0.625rem", marginBottom: "0.75rem" }} aria-hidden="true">
        {v.demUsd > 0 && <i className="dem" style={{ flex: v.demUsd }} />}
        {v.detUsd > 0 && <i className="det" style={{ flex: v.detUsd }} />}
        {v.payUsd > 0 && <i className="pay" style={{ flex: v.payUsd }} />}
      </div>
      {v.days != null && (
        <div className="eo-kv">
          <span className="eo-muted">{t("eo.vessels.waiting")}</span>
          <span>{t("ov.pending.docDays", { n: v.days })}</span>
        </div>
      )}
      <Link to={vesselRoute(v.projectNo)} state={{ focusProjectNo: v.projectNo }} className="eo-ghost" style={{ marginTop: "0.875rem" }}>
        {t("eo.vessels.open")}
      </Link>
    </>
  );
}

/**
 * Kartın dökümü. Widget'ta ortada pencere olarak, tıklanan kartın yönünden büyüyerek açılır;
 * Keskin'de sağdan çekmece. İçerik aynıdır ve iç içe kart yoktur.
 */
export function DetailPanel({
  detail,
  onClose,
  vm,
  m,
  view,
}: {
  detail: DetailState | null;
  onClose: () => void;
  vm: EmOverviewModel;
  m: EnergyOverviewViewModel;
  view: "widget" | "sharp";
}) {
  const { t } = useLocale();
  const kind = detail && "kind" in detail ? detail.kind : null;
  const vessel = detail && "vessel" in detail ? (m.exposure.find((v) => v.projectNo === detail.vessel) ?? null) : null;
  const list = kind ? m[kind] : null;
  const title = vessel ? vessel.label || vessel.projectNo : kind ? t(TEXT[kind].title) : "";
  const subtitle = vessel ? vessel.projectNo : kind ? `${t(TEXT[kind].sub)} · ${vm.periodScope.label}` : "";
  const body = kind && list ? <ListDetail kind={kind} list={list} m={m} /> : vessel ? <VesselDetail v={vessel} m={m} /> : null;
  const onOpenChange = (open: boolean) => !open && onClose();

  if (view === "sharp") {
    return (
      <EoSheet open={detail !== null} onOpenChange={onOpenChange} title={title} subtitle={subtitle}>
        {body}
      </EoSheet>
    );
  }
  const o = detail?.origin;
  const origin = { style: o ? { transformOrigin: `calc(50% + ${Math.round(o.x)}px) calc(50% + ${Math.round(o.y)}px)` } : undefined };
  return (
    <Dialog open={detail !== null} onOpenChange={onOpenChange}>
      <DialogContent size="lg" {...origin}>
        <DialogHeader className="">
          <DialogTitle className="">{title}</DialogTitle>
          <DialogDescription className="">{subtitle}</DialogDescription>
        </DialogHeader>
        <div className="eo-scope" data-view="widget">{body}</div>
      </DialogContent>
    </Dialog>
  );
}
