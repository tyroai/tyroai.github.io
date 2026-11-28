import { HugeiconsIcon } from "@hugeicons/react";
import AnchorIcon from "@hugeicons/core-free-icons/AnchorIcon";
import FerryBoatIcon from "@hugeicons/core-free-icons/FerryBoatIcon";
import { Marker } from "react-map-gl/maplibre";
import { RichTooltip } from "@/freight/components/common/RichTooltip";
import { dayY, tons, usePct, useVoyageName } from "./fmt";
import type { Voyage } from "./model";
import { useEvoLocale } from "./strings";
import type { FleetRoute } from "./useFleetRoutes";

const KM_PER_NM = 1.852;

/** Seçili seferin iki limanı: çizginin uçlarında işaret ve ad (yükleme dolu, tahliye halka). */
export function FocusPorts({ route }: { route: FleetRoute }) {
  const { t } = useEvoLocale();
  const c = route.g.line.geometry.coordinates;
  const ends = [
    { k: "lp", at: c[0], name: route.v.from, sub: route.v.fromCountry, date: route.v.dates[0] },
    { k: "dp", at: c[c.length - 1], name: route.v.to, sub: route.v.toCountry, date: route.v.eta },
  ];
  return (
    <>
      {ends.map((e) =>
        e.at ? (
          // İşaret noktanın tam üstünde, ad altında (mutlak konumlu, ortalamayı bozmaz).
          <Marker key={e.k} longitude={e.at[0]} latitude={e.at[1]} anchor="center" style={{ zIndex: 2 }}>
            <RichTooltip
              icon={AnchorIcon}
              title={e.name}
              lead={e.sub}
              rows={e.date ? [{ label: e.k === "lp" ? "LP-ETA" : "DP-ETA", value: dayY(e.date) }] : undefined}
              side="top"
              align="center"
              width={240}
              delayDuration={120}
            >
              <span className="evo-port-pin" data-k={e.k} tabIndex={0} aria-label={`${t(e.k === "lp" ? "evo.map.lp" : "evo.map.dp")}: ${e.name}`}>
                <i />
                <span>{e.name}</span>
              </span>
            </RichTooltip>
          </Marker>
        ) : null,
      )}
    </>
  );
}

/**
 * Seçili seferin gemisi: rotanın üstünde ikonlu işaret, yanında adı ve ilerleme yüzdesi. Bilgi
 * balonu gidilen ve kalan deniz milini (haritadaki çizgiyle aynı hesap) ve ETA'yı söyler.
 */
export function FocusShip({ route, progress, at }: { route: FleetRoute; progress: number; at: number[] }) {
  const { t } = useEvoLocale();
  const pct = usePct();
  const name = useVoyageName();
  const v: Voyage = route.v;
  const total = route.g.totalKm / KM_PER_NM;
  const nm = (x: number) => t(route.sea ? "evo.route.nm" : "evo.route.nmApprox", { v: tons(x) });
  const p = Math.round(progress * 100);
  return (
    // İkon noktanın tam üstünde; ad ve yüzde ikonun üstünde, yana taşıp panellerin altına girmez.
    <Marker longitude={at[0]} latitude={at[1]} anchor="center" style={{ zIndex: 4 }}>
      <RichTooltip
        icon={FerryBoatIcon}
        title={name(v)}
        lead={`${v.from} → ${v.to}`}
        rows={[
          { label: t("evo.route.progress"), value: pct(p) },
          { label: t("evo.route.sailed"), value: nm(total * progress) },
          { label: t("evo.route.toGo"), value: nm(total * (1 - progress)) },
          ...(v.eta ? [{ label: "ETA", value: dayY(v.eta) }] : []),
        ]}
        side="top"
        align="center"
        width={260}
        delayDuration={120}
      >
        <span className="evo-ship" tabIndex={0} aria-label={`${t("evo.map.ship")}: ${name(v)}, ${t("evo.det.progress", { pct: pct(p) })}`}>
          <span className="halo" aria-hidden="true" />
          <span className="badge" aria-hidden="true">
            <HugeiconsIcon icon={FerryBoatIcon} size={15} strokeWidth={1.9} />
          </span>
          <span className="tag">
            <b>{name(v)}</b>
            <span className="num">{pct(p)}</span>
          </span>
        </span>
      </RichTooltip>
    </Marker>
  );
}
