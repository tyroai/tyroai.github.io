import { HugeiconsIcon } from "@hugeicons/react";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import FerryBoatIcon from "@hugeicons/core-free-icons/FerryBoatIcon";
import Search01Icon from "@hugeicons/core-free-icons/Search01Icon";
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon";
import { riskTone, type Stage, type Voyage } from "./model";
import { useVoyageName } from "./fmt";
import { useEvoLocale } from "./strings";

/**
 * Aşamanın işareti: her aşamanın hem tonu hem şekli var (yükleme kare, deniz daire, liman eşkenar
 * dörtgen, atanmamış halka). Renk tek başına anlam taşımaz.
 */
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

/** Seferin gemi işareti: aşamanın soluk zemininde gemi simgesi. */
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

/** Seferin adı (`useVoyageName`); gemi adı yoksa soluk yazılır. Her sefer satırında ad ve segment birlikte. */
export function VesselName({ v }: { v: Voyage }) {
  const name = useVoyageName();
  return v.vessel ? <>{v.vessel}</> : <span className="evo-mut">{name(v)}</span>;
}

/** Segment · rota satırı: her sefer kartının ikinci satırı. */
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

/** Kişiye sefer segmenti atanmamış: sayfa açılır ama gösterecek sefer yetkiden boştur. */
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

/**
 * Arama kutusu: gemi, proje, liman ve segmentte arar (Türkçe büyük-küçük harf eşit). Doluyken sonuç
 * sayısı ve temizle düğmesi, boşken "/" kısayolu görünür; Esc kutuyu boşaltır. Sayfada "/" en yakın
 * aramaya odaklar (`EnergyVesselsPage`).
 */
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
