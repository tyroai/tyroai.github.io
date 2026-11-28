import { day } from "./fmt";
import type { Voyage } from "./model";
import { SegRoute, Shape, VesselName } from "./parts";
import { useEvoLocale } from "./strings";

/** Listedeki sefer satırı: gemi ve ETA, segment ve rota, ilerleme. Dikkat isteyen seferde işaret. */
export function VoyageItem({ v, pressed, onPick, flagged }: { v: Voyage; pressed: boolean; onPick: (no: string) => void; flagged?: boolean }) {
  const { t } = useEvoLocale();
  return (
    <button type="button" className="evo-item" aria-pressed={pressed} onClick={() => onPick(v.no)}>
      <span className="t">
        <Shape stage={v.stage} />
        <b>
          <VesselName v={v} />
        </b>
        {flagged && <i className="flag" title={t("evo.mini.attention")} aria-label={t("evo.mini.attention")} />}
        <span className="num">{v.eta ? `ETA ${day(v.eta)}` : "—"}</span>
      </span>
      <SegRoute v={v} />
      <div className="evo-prog" aria-hidden="true">
        <i style={{ width: `${Math.round(v.progress * 100)}%`, background: `var(--evo-s-${v.stage})` }} />
      </div>
    </button>
  );
}
