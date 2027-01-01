import * as React from "react";
import { getDateNameLocale } from "@/lib/numberLocale";
import { dayY, useVoyageName } from "./fmt";
import { rowMenuProps, useOpenVoyageMenu } from "./menu";
import type { Ranked } from "./model";
import { Shape } from "./parts";
import { useEvoLocale } from "./strings";
import { lane, posIn, riverWindow } from "./fleet";

export function River({ list, selected, onPick, today }: { list: readonly Ranked[]; selected: string | null; onPick: (no: string) => void; today: string }) {
  const { t } = useEvoLocale();
  const voyageName = useVoyageName();
  const openMenu = useOpenVoyageMenu();
  const voyages = React.useMemo(() => list.map((r) => r.v), [list]);
  const w = React.useMemo(() => riverWindow(voyages, today), [voyages, today]);
  const month = React.useMemo(() => new Intl.DateTimeFormat(getDateNameLocale(), { month: "short" }), []);
  if (!list.length) return null;
  return (
    <section className="evo-card evo-river" aria-label={t("evo.river.title")}>
      <h2>
        {t("evo.river.title")}
        <span className="evo-legend">
          <span>
            <i className="sw" data-k="load" />
            {t("evo.river.load")}
          </span>
          <span>
            <i className="sw" data-k="sea" />
            {t("evo.river.sea")}
          </span>
          <span>
            <i className="sw" data-k="wait" />
            {t("evo.river.wait")}
          </span>
          <span>
            <i className="sw" data-k="eta" />
            {t("evo.river.eta")}
          </span>
        </span>
      </h2>
      <div className="evo-rv-wrap">
        <div className="evo-rv">
          {list.map((r) => {
            const l = lane(r.v, w, today);
            const name = voyageName(r.v);
            const menu = rowMenuProps(openMenu, r.v.project);
            return (
              <React.Fragment key={r.v.no}>
                <div className="lab" onContextMenu={menu.onContextMenu}>
                  <Shape stage={r.v.stage} />
                  <span title={[name, r.v.no, r.v.segment].filter(Boolean).join(" · ")}>{name}</span>
                  <small className="num">{r.score}</small>
                </div>
                <button
                  type="button"
                  className="lane"
                  aria-current={r.v.no === selected}
                  aria-label={t("evo.river.lane", { vessel: name, from: r.v.from, to: r.v.to, date: dayY(r.v.eta) })}
                  onClick={() => onPick(r.v.no)}
                  {...menu}
                >
                  {l.parts.map((p, i) => (
                    <span key={i} className="seg" data-k={p.kind} style={{ left: `${p.left}%`, width: `${p.width}%` }} />
                  ))}
                  {l.eta !== null && <span className="eta" style={{ left: `${l.eta}%` }} />}
                </button>
              </React.Fragment>
            );
          })}
          <div />
          <div className="axis" aria-hidden="true">
            {w.months.map((m) => (
              <span key={m} style={{ left: `${posIn(w, m)}%` }}>
                {month.format(new Date(`${m}T12:00:00`))}
              </span>
            ))}
          </div>
          <span className="todayline" style={{ left: `calc(var(--evo-lab) + (100% - var(--evo-lab)) * ${posIn(w, today) / 100})` }}>
            <span>{t("evo.today")}</span>
          </span>
        </div>
      </div>
    </section>
  );
}
