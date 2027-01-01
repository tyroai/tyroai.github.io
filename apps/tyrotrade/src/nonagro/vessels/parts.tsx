import { HugeiconsIcon } from "@hugeicons/react";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import FerryBoatIcon from "@hugeicons/core-free-icons/FerryBoatIcon";
import Search01Icon from "@hugeicons/core-free-icons/Search01Icon";
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon";
import { riskTone, type Stage, type Voyage } from "./model";
import type { ErpStatus } from "./erpStatus";
import { useErpLabel, useVoyageName } from "./fmt";
import { useEvoLocale } from "./strings";

export function Shape({ stage }: { stage: Stage }) {
  return <i className="evo-shape" data-s={stage} aria-hidden="true" />;
}

export function StageTag({ stage }: { stage: Stage }) {
  const { t } = useEvoLocale();
  return (
    <span className="evo-tag" data-s={stage}>
      <Shape stage={stage} />
      {t(`evo.stage.${stage}`)}
    </span>
  );
}

export function ErpTag({ s }: { s: ErpStatus }) {
  const { t } = useEvoLocale();
  const label = useErpLabel();
  return (
    <span className="evo-tag" data-erp={s.terminal ? "end" : ""} title={t("evo.erp.title")} lang={s.key.startsWith("proj") ? undefined : "en"}>
      {label(s)}
    </span>
  );
}

export function StatusTag({ v }: { v: Pick<Voyage, "stage" | "erp"> }) {
  return v.erp.terminal ? <ErpTag s={v.erp} /> : <StageTag stage={v.stage} />;
}

export function ProjLine({ v }: { v: Pick<Voyage, "no" | "vessel" | "title" | "stage" | "project" | "cargo" | "erp"> }) {
  const { t } = useEvoLocale();
  const name = useVoyageName();
  const label = useErpLabel();
  const showTitle = !v.vessel && name(v) !== v.title;
  return (
    <span className="evo-pid">
      <span className="num">{v.no}</span>
      <span className="st" data-end={v.erp.terminal || undefined} title={t("evo.erp.title")} lang={v.erp.key.startsWith("proj") ? undefined : "en"}>
        {label(v.erp)}
      </span>
      {showTitle && (
        <span className="ttl" title={v.title}>
          {v.title}
        </span>
      )}
    </span>
  );
}

export function VMark({ stage, size = "md" }: { stage: Stage; size?: "md" | "sm" }) {
  return (
    <span className="evo-vmark" data-s={stage} data-size={size} aria-hidden="true">
      <HugeiconsIcon icon={FerryBoatIcon} size={size === "sm" ? 15 : 20} strokeWidth={1.7} />
    </span>
  );
}

export function RiskScore({ score }: { score: number }) {
  const { t } = useEvoLocale();
  return (
    <span className="evo-score num" data-r={riskTone(score)} aria-label={t("evo.riskAria", { n: score })}>
      {score}
    </span>
  );
}

export function VesselName({ v }: { v: Voyage }) {
  const name = useVoyageName();
  return v.vessel ? <>{v.vessel}</> : <span className="evo-mut">{name(v)}</span>;
}

export function SegRoute({ v }: { v: Pick<Voyage, "segment" | "from" | "to"> }) {
  return (
    <span className="evo-segroute">
      {v.segment && <b>{v.segment}</b>}
      <span>
        {v.from} → {v.to}
      </span>
    </span>
  );
}

export function NoScope() {
  const { t } = useEvoLocale();
  return (
    <div className="evo-noscope" role="status">
      <VMark stage="tbn" />
      <h2>{t("evo.noScope.title")}</h2>
      <p>{t("evo.noScope.body")}</p>
    </div>
  );
}

export function SearchBox({ value, onChange, count, total }: { value: string; onChange: (v: string) => void; count?: number; total?: number }) {
  const { t } = useEvoLocale();
  const phone = useMediaQuery("(max-width: 639.98px)");
  return (
    <label className="evo-search" data-evo-search="">
      <HugeiconsIcon icon={Search01Icon} size={15} strokeWidth={1.8} aria-hidden />
      <input
        type="text"
        inputMode="search"
        enterKeyHint="search"
        autoComplete="off"
        spellCheck={false}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== "Escape" || !value) return;
          e.preventDefault();
          e.stopPropagation();
          onChange("");
        }}
        placeholder={t(phone ? "evo.searchShort" : "evo.search")}
        aria-label={t("evo.search")}
      />
      {value && count !== undefined && total !== undefined && (
        <span className="n num" aria-live="polite">
          {t("evo.search.count", { n: count, total })}
        </span>
      )}
      {value ? (
        <button type="button" className="x" aria-label={t("evo.search.clear")} title={t("evo.search.clear")} onClick={() => onChange("")}>
          <HugeiconsIcon icon={Cancel01Icon} size={13} strokeWidth={2} />
        </button>
      ) : (
        <kbd aria-hidden="true">/</kbd>
      )}
    </label>
  );
}
