import * as React from "react";
import { useVesselsLive } from "@/nonagro/surface";
import { HugeiconsIcon } from "@hugeicons/react";
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon";
import FolderOpenIcon from "@hugeicons/core-free-icons/FolderOpenIcon";
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon";
import { FleetMap } from "./FleetMap";
import { useProjectRealizedPnl } from "@/freight/hooks/useProjectRealizedPnl";
import { day, dayY, tons, usdM, useMargin, useReasonText } from "./fmt";
import { riskTone, type Lens, type Ranked, type Stage } from "./model";
import { RiskScore, SearchBox, SegRoute, Shape, StageTag, VesselName } from "./parts";
import { River } from "./River";
import { realizedCell } from "./realized";
import { RouteProgress } from "./RouteStrip";
import { useEvoLocale } from "./strings";

/**
 * Haritadaki kartın göstergeleri. Gerçekleşen K&Z sefer dosyasıyla aynı kancadan (önbellek ortak):
 * kart açılınca istenir, dosya açıldığında yeniden sorulmaz.
 */
function IntelKpis({ r }: { r: Ranked }) {
  const { t } = useEvoLocale();
  const margin = useMargin();
  const v = r.v;
  const rc = realizedCell(useProjectRealizedPnl(v.no), t, margin);
  return (
    <dl className="evo-kpis">
      <div>
        <dt>{t("evo.risk")}</dt>
        <dd className={`num ${riskTone(r.score) === 3 ? "evo-neg" : riskTone(r.score) === 2 ? "evo-warn" : ""}`}>{r.score}</dd>
      </div>
      <div>
        <dt>{t("evo.estPl")}</dt>
        <dd className={`num ${v.est.pl < 0 ? "evo-neg" : ""}`}>{usdM(v.est.pl)}</dd>
      </div>
      <div>
        <dt>{t("evo.realPl")}</dt>
        <dd className={`num ${rc.tone}`} title={rc.sub || undefined}>{rc.value}</dd>
      </div>
      <div>
        <dt>{t("evo.exposure")}</dt>
        <dd className="num">{v.exposure ? usdM(v.exposure.totalUsd) : "—"}</dd>
      </div>
    </dl>
  );
}

/** Etkin süzgeçlerin etiketi: aşama ya da mercek, yanında kaldırma düğmesi. */
export function FilterChips({
  stage,
  lens,
  onClearStage,
  onClearLens,
}: {
  stage: Stage | null;
  lens: Lens | null;
  onClearStage: () => void;
  onClearLens: () => void;
}) {
  const { t } = useEvoLocale();
  return (
    <>
      {stage && (
        <span className="evo-lens">
          {t(`evo.stage.${stage}`)}
          <button type="button" aria-label={t("evo.clear")} title={t("evo.clear")} onClick={onClearStage}>
            <HugeiconsIcon icon={Cancel01Icon} size={11} strokeWidth={2} />
          </button>
        </span>
      )}
      {lens && (
        <span className="evo-lens">
          {t(`evo.lens.${lens}`)}
          <button type="button" aria-label={t("evo.clear")} title={t("evo.clear")} onClick={onClearLens}>
            <HugeiconsIcon icon={Cancel01Icon} size={11} strokeWidth={2} />
          </button>
        </span>
      )}
    </>
  );
}

/**
 * Gözetleme: solda filonun haritası ve seçili seferin kartı, sağda riske göre sıralı izleme
 * listesi, altta zaman çizelgesi. Klavyeyle ↑ ↓ gezilir, Enter dosyayı açar (sayfa düzeyinde).
 */
export function WatchView({
  list,
  selected,
  onPick,
  onOpen,
  stage,
  lens,
  onClearStage,
  onClearLens,
  today,
  q,
  onQ,
  total,
}: {
  list: readonly Ranked[];
  selected: Ranked | null;
  onPick: (no: string) => void;
  onOpen: (no: string) => void;
  stage: Stage | null;
  lens: Lens | null;
  onClearStage: () => void;
  onClearLens: () => void;
  today: string;
  /** Sayfanın ortak araması; `list` ona göre süzülmüş gelir. */
  q: string;
  onQ: (q: string) => void;
  total: number;
}) {
  const { t } = useEvoLocale();
  const live = useVesselsLive();
  const why = useReasonText();
  const voyages = React.useMemo(() => list.map((r) => r.v), [list]);
  const named = React.useMemo(() => new Set([...list].sort((a, b) => b.score - a.score).slice(0, 3).map((r) => r.v.no)), [list]);
  const listRef = React.useRef<HTMLOListElement>(null);
  // Seçili sefer kartı haritanın sol altında durur; harita onun payını bırakarak odaklanır. Dar
  // haritada kart haritanın altına iner, pay kalkar.
  const mapRef = React.useRef<HTMLDivElement>(null);
  const [wideMap, setWideMap] = React.useState(true);
  React.useEffect(() => {
    const el = mapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWideMap(el.clientWidth > 560));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const sel = selected?.v;

  // Klavyeyle seçilen satır görünür kalsın (liste kendi içinde kayar, sayfa kaymaz).
  React.useEffect(() => {
    const ol = listRef.current;
    const row = ol?.querySelector<HTMLElement>(`[data-no="${CSS.escape(sel?.no ?? "")}"]`);
    if (!ol || !row) return;
    // `scrollIntoView` sayfayı da kaydırırdı; yalnız listenin kendi kaydırması ayarlanır.
    const top = row.getBoundingClientRect().top - ol.getBoundingClientRect().top + ol.scrollTop;
    if (top < ol.scrollTop) ol.scrollTop = top;
    else if (top + row.offsetHeight > ol.scrollTop + ol.clientHeight) ol.scrollTop = top + row.offsetHeight - ol.clientHeight;
  }, [sel?.no]);

  return (
    <>
      <div className="evo-watch-grid">
        <div ref={mapRef} className="evo-watch-map">
          <FleetMap
            voyages={voyages}
            focus={sel?.no ?? null}
            named={named}
            onPick={onPick}
            padding={wideMap ? { top: 40, bottom: 40, left: 342, right: 40 } : 30}
          />
          {sel && selected && (
            <section className="evo-card evo-intel" aria-label={t("evo.intel.aria")}>
              <div className="row1">
                <Shape stage={sel.stage} />
                <b className="v">
                  <VesselName v={sel} />
                </b>
                <StageTag stage={sel.stage} />
              </div>
              <SegRoute v={sel} />
              <RouteProgress v={sel} today={today} />
              <div className="evo-mut meta">
                {[sel.eta ? `ETA ${dayY(sel.eta)}` : null, `${sel.cargo.productName} ${tons(sel.cargo.tons)} t`].filter(Boolean).join(" · ")}
              </div>
              <IntelKpis r={selected} />
              {/* Kartın birincil eylemi: marka tonunda dolgu, solda dosya ikonu, sağda yön oku. */}
              <button type="button" className="evo-open" onClick={() => onOpen(sel.no)}>
                <HugeiconsIcon icon={FolderOpenIcon} size={18} strokeWidth={1.9} aria-hidden="true" />
                <span>{t("evo.open")}</span>
                <HugeiconsIcon icon={ArrowRight01Icon} size={16} strokeWidth={2} aria-hidden="true" className="evo-open-go" />
              </button>
            </section>
          )}
        </div>
        <section className="evo-card evo-watch" aria-label={t("evo.watch.title")}>
          <h2>
            {t("evo.watch.title")}
            <FilterChips stage={stage} lens={lens} onClearStage={onClearStage} onClearLens={onClearLens} />
            <span className="keys" aria-hidden="true">
              {lens === "pl" ? null : <span>{t("evo.watch.sorted")}</span>}
              <span className="kb">
                <kbd>↑</kbd>
                <kbd>↓</kbd> <kbd>↵</kbd>
              </span>
            </span>
          </h2>
          <SearchBox value={q} onChange={onQ} count={list.length} total={total} />
          <p className="evo-sr">{t("evo.watch.keys")}</p>
          {list.length ? (
            <ol ref={listRef}>
              {list.map((r) => (
                <li key={r.v.no}>
                  <button type="button" className="evo-wl" data-no={r.v.no} aria-current={r.v.no === sel?.no} onClick={() => (window.matchMedia("(pointer: coarse)").matches ? onOpen(r.v.no) : onPick(r.v.no))} onDoubleClick={() => onOpen(r.v.no)}>
                    <RiskScore score={r.score} />
                    <span className="body">
                      <span className="t">
                        <Shape stage={r.v.stage} />
                        <b>
                          <VesselName v={r.v} />
                        </b>
                        <span className="num evo-mut">{day(r.v.eta)}</span>
                      </span>
                      <SegRoute v={r.v} />
                      <ul>
                        {(r.reasons.length ? r.reasons.slice(0, 2).map(why) : [t("evo.reason.ok")]).map((x) => (
                          <li key={x}>{x}</li>
                        ))}
                      </ul>
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          ) : (
            <p className="evo-empty">{t(!live ? "evo.blank" : q ? "evo.search.none" : "evo.empty")}</p>
          )}
        </section>
      </div>
      <River list={list} selected={sel?.no ?? null} onPick={onPick} today={today} />
    </>
  );
}
