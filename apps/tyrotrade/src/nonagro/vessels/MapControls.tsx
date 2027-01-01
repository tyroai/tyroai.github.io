import * as React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import PlusSignIcon from "@hugeicons/core-free-icons/PlusSignIcon";
import MinusSignIcon from "@hugeicons/core-free-icons/MinusSignIcon";
import CenterFocusIcon from "@hugeicons/core-free-icons/CenterFocusIcon";
import type { MapRef } from "react-map-gl/maplibre";
import { useEvoLocale } from "./strings";

export const DEFAULT_VIEW = { longitude: 20, latitude: 15, zoom: 1.1 } as const;

export function MapControls({ map, onReset }: { map: React.RefObject<MapRef | null>; onReset?: () => void }) {
  const { t } = useEvoLocale();
  const items = [
    { key: "in", icon: PlusSignIcon, label: t("evo.map.zoomIn"), run: () => map.current?.zoomIn({ duration: 250 }) },
    { key: "out", icon: MinusSignIcon, label: t("evo.map.zoomOut"), run: () => map.current?.zoomOut({ duration: 250 }) },
    {
      key: "reset",
      icon: CenterFocusIcon,
      label: t("evo.map.reset"),
      run: () => (onReset ? onReset() : map.current?.flyTo({ center: [DEFAULT_VIEW.longitude, DEFAULT_VIEW.latitude], zoom: DEFAULT_VIEW.zoom, duration: 400 })),
    },
  ];
  return (
    <div className="evo-map-ctl" role="group" aria-label={t("evo.map.controls")}>
      {items.map((i) => (
        <button key={i.key} type="button" onClick={i.run} aria-label={i.label} title={i.label}>
          <HugeiconsIcon icon={i.icon} size={18} strokeWidth={1.9} aria-hidden="true" />
        </button>
      ))}
    </div>
  );
}

export function collapseAttribution(map: React.RefObject<MapRef | null>) {
  const attrib = map.current?.getMap?.().getContainer().querySelector<HTMLElement>(".maplibregl-ctrl-attrib");
  attrib?.classList.remove("maplibregl-compact-show");
}
