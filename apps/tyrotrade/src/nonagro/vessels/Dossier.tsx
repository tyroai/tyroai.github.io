import * as React from "react";
import { Link } from "react-router-dom";
import { HugeiconsIcon } from "@hugeicons/react";
import AlertDiamondIcon from "@hugeicons/core-free-icons/AlertDiamondIcon";
import Clock01Icon from "@hugeicons/core-free-icons/Clock01Icon";
import Coins01Icon from "@hugeicons/core-free-icons/Coins01Icon";
import LinkSquare02Icon from "@hugeicons/core-free-icons/LinkSquare02Icon";
import Note01Icon from "@hugeicons/core-free-icons/Note01Icon";
import { useProjectRealizedPnl } from "@/freight/hooks/useProjectRealizedPnl";
import { vesselRoute } from "@/freight/routes";
import { useSurface } from "@/nonagro/surface";
import { pressable } from "./act";
import { DossierTabs } from "./DossierTabs";
import { MoneySheets, type MoneySheet } from "./MoneySheets";
import { Milestones, RouteStrip } from "./RouteStrip";
import { dayY, tons, usd, usdM, useMargin } from "./fmt";
import { waitDays, type Voyage } from "./model";
import { realizedCell } from "./realized";
import { StageTag, VesselName, VMark } from "./parts";
import { useEvoLocale } from "./strings";

/**
 * Sefer dosyası: önce hikâye (rota, kilometre taşları, dört gösterge, dikkat edilecekler), geri
 * kalan her alan dört sekmede. Rakamlar Sefer Takibi'nin ayrıntı kartlarıyla aynı kaynaktan.
 * `map` verilirse altta seferin küçük haritası durur.
 */
export function Dossier({
  v,
  today,
  map,
  compact,
  headEnd,
}: {
  v: Voyage;
  today: string;
  map?: React.ReactNode;
  compact?: boolean;
  /** Başlık satırının sonundaki ek düğme (çekmecede kapatma). */
  headEnd?: React.ReactNode;
}) {
  const { t } = useEvoLocale();
  // Trade'de kayıt aynı uygulamada, eski tasarımın sefer ekranında (düzenleme ve gider dökümü orada).
  const erp = t(useSurface() === "trade" ? "evo.det.full" : "evo.det.erp");
  const margin = useMargin();
  const real = useProjectRealizedPnl(v.no);
  // Para dökümleri (Sefer Takibi'ndeki kartların çekmeceleri); gösterge ve Para sekmesi açar.
  const [sheet, setSheet] = React.useState<MoneySheet | null>(null);
  const vp = v.project.vesselPlan;
  const wait = waitDays(v, today);
  const rc = realizedCell(real, t, margin);

  const attn: { k: "bad" | "warn" | "info"; icon: typeof AlertDiamondIcon; body: React.ReactNode }[] = [];
  const ex = v.exposure;
  if (ex && ex.demUsd + ex.detUsd > 0)
    attn.push({
      k: "bad",
      icon: AlertDiamondIcon,
      body: (
        <>
          <b>{t("evo.att.dem", { usd: usdM(ex.demUsd + ex.detUsd) })}</b> {t("evo.att.demParts", { dem: usd(ex.demUsd), det: usd(ex.detUsd) })}
        </>
      ),
    });
  if (wait > 0) attn.push({ k: "warn", icon: Clock01Icon, body: <b>{t("evo.att.wait", { n: wait, date: dayY(v.eta) })}</b> });
  if (v.pending)
    attn.push({
      k: "warn",
      icon: Coins01Icon,
      body: (
        <>
          <b>{t("evo.att.pay")}</b>{" "}
          {v.payment.balance != null
            ? t("evo.att.payBalance", { usd: usd(v.payment.balance), date: dayY(v.payment.docDate) })
            : vp?.paymentTerm
              ? t("evo.att.payTerms", { terms: [vp.paymentTerm, vp.paymentSchedule].filter(Boolean).join(" – ") })
              : ""}
        </>
      ),
    });
  if (vp?.description) attn.push({ k: "info", icon: Note01Icon, body: vp.description });
  if (!ex) attn.push({ k: "info", icon: Note01Icon, body: <span className="evo-mut">{t("evo.att.untracked")}</span> });

  return (
    <article className="evo-det" data-compact={compact || undefined}>
      {/* İşaret, ad ve aşama, altında proje satırı tek blok; düğmeler sağda, ikisiyle de ortalı. */}
      <div className="evo-p-head">
        <VMark stage={v.stage} />
        <div className="evo-p-id">
          <div className="evo-p-name">
            <h2>
              <VesselName v={v} />
            </h2>
            <StageTag stage={v.stage} />
          </div>
          <p className="evo-p-sub" title={v.title}>
            <span className="num">{v.no}</span>
            {v.segment && <b>{v.segment}</b>}
            <span>{v.title}</span>
          </p>
        </div>
        <Link className="evo-btn" to={vesselRoute(v.no)} aria-label={erp} title={erp}>
          <HugeiconsIcon icon={LinkSquare02Icon} size={16} strokeWidth={1.8} />
          <span data-lb="">{erp}</span>
        </Link>
        {headEnd}
      </div>
      <RouteStrip v={v} today={today} />
      <Milestones v={v} today={today} />
      <dl className="evo-kpis">
        <div>
          <dt>{t("evo.det.qty")}</dt>
          <dd className="num">
            {tons(v.cargo.tons)} t<small>{v.cargo.productName}</small>
          </dd>
        </div>
        <div>
          <dt>{t("evo.det.value")}</dt>
          <dd className="num">
            {usdM(v.cargo.amountUsd)}
            <small>{v.cargo.pricePerTon ? t("evo.det.perTon", { v: usd(v.cargo.pricePerTon) }) : "—"}</small>
          </dd>
        </div>
        <div {...pressable(() => setSheet("pl"), t("evo.det.plOpen"))}>
          <dt>{t("evo.estPl")}</dt>
          <dd className={`num ${v.est.pl < 0 ? "evo-neg" : ""}`}>
            {usdM(v.est.pl)}
            <small>{v.est.margin !== null ? t("evo.det.margin", { v: margin(v.est.margin) }) : "—"}</small>
          </dd>
        </div>
        <div {...pressable(() => setSheet("pl"), t("evo.det.plOpen"))}>
          <dt>{t("evo.det.realPl")}</dt>
          <dd className={`num ${rc.tone}`} aria-busy={real.fetching || undefined}>
            {rc.value}
            <small>{rc.sub}</small>
          </dd>
        </div>
      </dl>
      {attn.length > 0 && (
        <div className="evo-attn">
          {attn.map((a, i) => (
            <div key={i} data-k={a.k}>
              <span className="ib" aria-hidden="true">
                <HugeiconsIcon icon={a.icon} size={16} strokeWidth={1.8} />
              </span>
              <span>{a.body}</span>
            </div>
          ))}
        </div>
      )}
      <DossierTabs v={v} real={real} onSheet={setSheet} />
      <MoneySheets v={v} open={sheet} onOpen={setSheet} />
      {map && <div className="evo-mapbox">{map}</div>}
    </article>
  );
}
