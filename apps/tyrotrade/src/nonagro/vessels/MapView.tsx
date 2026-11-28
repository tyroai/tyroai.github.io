import * as React from "react";
import { useVesselsLive } from "@/nonagro/surface";
import { getDateNameLocale } from "@/lib/numberLocale";
import { Dossier } from "./Dossier";
import { FleetMap } from "./FleetMap";
import { dayY, useVoyageName } from "./fmt";
import { addDays, daysBetween, STAGES, type Ranked, type Stage, type Voyage } from "./model";
import { SearchBox, Shape } from "./parts";
import { useEvoLocale } from "./strings";
import { posIn, scrubWindow } from "./fleet";
import { VoyageItem } from "./VoyageItem";

/**
 * Harita sahnesi: harita sahnenin kendisi. Üstte aşama süzgeci, solda seferler, sağda seçili
 * seferin dosyası, altta zaman çubuğu: çubuk kayınca gemiler o tarihteki konumlarına gider.
 */
export function MapView({
  list,
  all,
  selected,
  onPick,
  stage,
  onStage,
  today,
  q,
  onQ,
  total,
}: {
  list: readonly Ranked[];
  /** Aşama süzgecinden önceki küme: çiplerdeki sayılar bundan. */
  all: readonly Voyage[];
  selected: Voyage | null;
  onPick: (no: string) => void;
  stage: Stage | null;
  onStage: (s: Stage | null) => void;
  today: string;
  /** Sayfanın ortak araması; `list` ona göre süzülmüş gelir. */
  q: string;
  onQ: (q: string) => void;
  total: number;
}) {
  const { t } = useEvoLocale();
  const live = useVesselsLive();
  const voyageName = useVoyageName();
  const [date, setDate] = React.useState(today);
  const shown = React.useMemo(() => list.map((r) => r.v), [list]);
  const named = React.useMemo(() => new Set(list.slice(0, 3).map((r) => r.v.no)), [list]);
  const w = React.useMemo(() => scrubWindow(shown, today), [shown, today]);
  const month = React.useMemo(() => new Intl.DateTimeFormat(getDateNameLocale(), { month: "short" }), []);
  const rel = daysBetween(today, date);
  // Bindirmeler yalnız geniş sahnede haritanın üstünde durur; harita onların payını bırakarak odaklanır.
  const stageRef = React.useRef<HTMLDivElement>(null);
  const [wide, setWide] = React.useState(true);
  React.useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWide(el.clientWidth > 960));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={stageRef} className="evo-mp-stage">
      <div className="evo-mp-map">
        <FleetMap
          voyages={shown}
          focus={selected?.no ?? null}
          named={named}
          date={date}
          onPick={onPick}
          padding={wide ? { top: 90, bottom: 130, left: 350, right: 440 } : 40}
        />
      </div>
      <div className="evo-mp-top" role="group" aria-label={t("evo.stage.aria")}>
        <button type="button" className="evo-chip" aria-pressed={!stage} onClick={() => onStage(null)}>
          {t("evo.all")} <span className="n num">{all.length}</span>
        </button>
        {STAGES.map((s) => (
          <button key={s} type="button" className="evo-chip" aria-pressed={stage === s} onClick={() => onStage(stage === s ? null : s)}>
            <Shape stage={s} />
            {t(`evo.stage.${s}`)} <span className="n num">{all.filter((v) => v.stage === s).length}</span>
          </button>
        ))}
      </div>
      <section className="evo-card evo-mp-list" aria-label={t("evo.map.list")}>
        <SearchBox value={q} onChange={onQ} count={list.length} total={total} />
        <div className="scroll" role="group" aria-label={t("evo.map.list")}>
          {shown.length ? (
            shown.map((v) => <VoyageItem key={v.no} v={v} pressed={v.no === selected?.no} onPick={onPick} />)
          ) : (
            <p className="evo-empty">{t(!live ? "evo.blank" : q ? "evo.search.none" : "evo.empty")}</p>
          )}
        </div>
      </section>
      <section className="evo-card evo-mp-card">
        {selected ? <Dossier v={selected} today={today} compact /> : <p className="evo-empty">{t(live ? "evo.select" : "evo.blank")}</p>}
      </section>
      <div className="evo-card evo-mp-time">
        <div className="when">
          <b className="num">{dayY(date)}</b>
          <span>{rel === 0 ? t("evo.today") : t("evo.map.rel", { n: `${rel > 0 ? "+" : "−"}${Math.abs(rel)}` })}</span>
        </div>
        <div className="scrub">
          <div className="rail" />
          {w.months.map((m) => (
            <span key={m} className="tick" style={{ left: `${posIn(w, m)}%` }}>
              <span>{month.format(new Date(`${m}T12:00:00`))}</span>
            </span>
          ))}
          {shown.map((v) =>
            v.eta && v.eta >= w.from && v.eta <= w.to ? (
              <span key={v.no} className="arr" data-s={v.stage} title={`${voyageName(v)} · ETA ${dayY(v.eta)}`} style={{ left: `${posIn(w, v.eta)}%` }} />
            ) : null,
          )}
          <span className="today" style={{ left: `${posIn(w, today)}%` }} title={t("evo.today")} />
          <span className="knob" style={{ left: `${posIn(w, date)}%` }} />
          <input
            type="range"
            min={0}
            max={w.span}
            value={Math.max(0, Math.min(w.span, daysBetween(w.from, date)))}
            onChange={(e) => setDate(addDays(w.from, Number(e.target.value)))}
            aria-label={t("evo.map.when")}
            aria-valuetext={dayY(date)}
          />
        </div>
        <button type="button" className="evo-btn" onClick={() => setDate(today)} disabled={rel === 0}>
          {t("evo.today")}
        </button>
      </div>
    </div>
  );
}
