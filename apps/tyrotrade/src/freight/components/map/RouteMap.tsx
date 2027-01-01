import * as React from "react";
import {
  Map,
  Source,
  Layer,
  Marker,
  AttributionControl,
  type MapRef,
} from "react-map-gl/maplibre";
import "maplibre-gl/dist/maplibre-gl.css";
import {
  Anchor,
  MapPin,
  MapPinOff,
  Ship as ShipIcon,
  Compass,
  Plus,
  Minus,
  Crosshair,
  X,
  Check,
  Clock,
  ArrowDownToLine,
  ArrowUpFromLine,
  Hourglass,
  CircleCheck,
  type LucideIcon,
} from "@/freight/icons";
import { cn } from "@/lib/utils";
import lineSliceAlong from "@turf/line-slice-along";
import along from "@turf/along";
import bearing from "@turf/bearing";
import { point } from "@turf/helpers";
import { HugeiconsIcon } from "@hugeicons/react";
import AnchorIcon from "@hugeicons/core-free-icons/AnchorIcon";
import ArrowDown01Icon from "@hugeicons/core-free-icons/ArrowDown01Icon";
import ArrowUp01Icon from "@hugeicons/core-free-icons/ArrowUp01Icon";
import Calendar03Icon from "@hugeicons/core-free-icons/Calendar03Icon";
import FerryBoatIcon from "@hugeicons/core-free-icons/FerryBoatIcon";
import { RichTooltip } from "@/freight/components/common/RichTooltip";
import type { Feature, LineString, Position } from "geojson";

import { GlassPanel } from "@/freight/components/glass/GlassPanel";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { DEFAULT_STYLE, RASTER_FALLBACK_STYLE } from "@/freight/lib/map/style";
import { useRouteGeometry } from "@/freight/hooks/useRouteGeometry";
import { useRouteProgress } from "@/freight/hooks/useRouteProgress";
import { formatDate } from "@/freight/lib/format";
import type { Project, Port } from "@/freight/lib/dataverse/entities";
import { lookupCountry } from "@/freight/lib/routing/countryCoordinates";
import {
  useBrandAccent,
  useResolvedBrandAccent,
  resolveBrandVar,
} from "@/freight/hooks/useBrandAccent";
import { useLocale } from "@/hooks/useLocale";


interface RouteMapProps {
  project: Project | null;
}

const STAGE_LABEL_KEY: Record<string, string> = {
  "pre-loading": "proj.map.stage.preLoading",
  "at-loading-port": "proj.map.stage.atLoadingPort",
  loading: "proj.map.stage.loading",
  "in-transit": "proj.map.stage.inTransit",
  "at-discharge-port": "proj.map.stage.atDischargePort",
  discharged: "proj.map.stage.discharged",
};

function stageLabel(stage: string, t: (key: string) => string): string {
  const key = STAGE_LABEL_KEY[stage];
  return key ? t(key) : stage;
}

function chipTone(token: string, opts?: { bg?: number; border?: number }) {
  return {
    bg: `color-mix(in oklab, ${token} ${opts?.bg ?? 10}%, transparent)`,
    text: `color-mix(in oklab, ${token} 70%, var(--foreground))`,
    border: `color-mix(in oklab, ${token} ${opts?.border ?? 30}%, transparent)`,
  };
}

const STAGE_TONE: Record<string, { bg: string; text: string; border: string }> = {
  "pre-loading": chipTone("var(--status-tbn)"),
  "at-loading-port": chipTone("var(--warning)"),
  loading: chipTone("var(--chart-3)"),
  "in-transit": chipTone("var(--brand-via)"),
  "at-discharge-port": chipTone("var(--success)"),
  discharged: chipTone("var(--status-completed)", { border: 35 }),
};
const FALLBACK_STAGE_TONE = STAGE_TONE["in-transit"];

function isPortDefined(p: {
  name?: string;
  lat?: number;
  lon?: number;
} | null | undefined): boolean {
  if (!p) return false;
  const hasName = typeof p.name === "string" && p.name.trim().length > 0 && p.name !== "—";
  const hasCoords =
    typeof p.lat === "number" &&
    typeof p.lon === "number" &&
    (p.lat !== 0 || p.lon !== 0);
  return hasName && hasCoords;
}

interface PlaceMarker {
  lon: number;
  lat: number;
  precise: boolean;
  label: string;
  country: string;
}

function resolvePlaceMarker(port: Port | null | undefined): PlaceMarker | null {
  if (!port) return null;
  if (isPortDefined(port)) {
    return {
      lon: port.lon,
      lat: port.lat,
      precise: true,
      label: port.name,
      country: port.country && port.country !== "—" ? port.country : "",
    };
  }
  const c = lookupCountry(port.country);
  if (c) {
    return { lon: c.lon, lat: c.lat, precise: false, label: c.name, country: "" };
  }
  return null;
}

const STAGE_ICON: Record<string, LucideIcon> = {
  "pre-loading": Anchor,
  "at-loading-port": Anchor,
  loading: ArrowDownToLine,
  "in-transit": ShipIcon,
  "at-discharge-port": MapPin,
  discharged: CircleCheck,
};

export function RouteMap({ project }: RouteMapProps) {
  const { t } = useLocale();
  const mapRef = React.useRef<MapRef>(null);
  const [mapReady, setMapReady] = React.useState(false);
  const [basemapFailed, setBasemapFailed] = React.useState(false);
  const [timelineOpen, setTimelineOpen] = React.useState(true);
  const accent = useBrandAccent();
  const resolvedAccent = useResolvedBrandAccent();
  const routeColor = React.useMemo(
    () => ({
      done: resolveBrandVar("--route-done", resolvedAccent.deep),
      remain: resolveBrandVar("--route-remain", "rgb(128, 128, 128)"),
    }),
    [resolvedAccent]
  );
  const geom = useRouteGeometry(project);
  const { progress, stage } = useRouteProgress(project);

  React.useEffect(() => {
    setTimelineOpen(true);
  }, [project?.projectNo]);

  const fitToRoute = React.useCallback(
    (animate: boolean) => {
      const map = mapRef.current;
      if (!map || !geom) return;
      const [west, south, east, north] = geom.bbox;
      const bottomPad = timelineOpen ? 200 : 110;
      map.fitBounds(
        [
          [west, south],
          [east, north],
        ],
        {
          padding: { top: 80, right: 80, bottom: bottomPad, left: 80 },
          duration: animate ? 900 : 0,
          maxZoom: 4.5,
        }
      );
    },
    [geom, timelineOpen]
  );

  React.useEffect(() => {
    if (!mapReady) return;
    fitToRoute(true);
  }, [mapReady, fitToRoute]);

  React.useEffect(() => {
    if (!mapReady) return;
    const map = mapRef.current?.getMap?.();
    if (!map) return;
    const container = map.getContainer();
    const attrib = container.querySelector<HTMLElement>(
      ".maplibregl-ctrl-attrib"
    );
    if (!attrib) return;
    attrib.classList.remove("maplibregl-compact-show");
    attrib.classList.add("maplibregl-compact");
  }, [mapReady]);

  const effectiveProgress = progress;

  const { completedLine, position, headingDeg } = React.useMemo(() => {
    if (!geom) {
      return { completedLine: null, position: null as Position | null, headingDeg: 0 };
    }
    const { line, totalKm } = geom;
    const km = Math.max(0.001, totalKm * Math.max(0.0001, Math.min(0.9999, effectiveProgress)));
    const completed: Feature<LineString> | null =
      effectiveProgress > 0
        ? (lineSliceAlong(line, 0, km, { units: "kilometers" }) as Feature<LineString>)
        : null;
    const position = geom.positionAt(effectiveProgress);
    let headingDeg = 0;
    if (completed && completed.geometry.coordinates.length >= 2) {
      const coords = completed.geometry.coordinates;
      headingDeg = bearing(point(coords[coords.length - 2]), point(coords[coords.length - 1]));
    } else if (line.geometry.coordinates.length >= 2) {
      const coords = line.geometry.coordinates;
      headingDeg = bearing(point(coords[0]), point(coords[1]));
    }
    return { completedLine: completed, position, headingDeg };
  }, [geom, effectiveProgress]);

  const chevrons = React.useMemo(() => {
    if (!geom) return [] as Array<{
      lon: number;
      lat: number;
      bearingDeg: number;
      done: boolean;
    }>;
    const { line, totalKm } = geom;
    const COUNT = 6;
    const out: Array<{
      lon: number;
      lat: number;
      bearingDeg: number;
      done: boolean;
    }> = [];
    for (let i = 0; i < COUNT; i++) {
      const t = 0.08 + (i / (COUNT - 1)) * 0.84;
      const km = totalKm * t;
      const here = along(line, km, { units: "kilometers" }).geometry
        .coordinates as [number, number];
      const halfStep = Math.max(0.5, totalKm * 0.005);
      const ahead = along(
        line,
        Math.min(totalKm, km + halfStep),
        { units: "kilometers" }
      ).geometry.coordinates as [number, number];
      const back = along(
        line,
        Math.max(0, km - halfStep),
        { units: "kilometers" }
      ).geometry.coordinates as [number, number];
      out.push({
        lon: here[0],
        lat: here[1],
        bearingDeg: bearing(point(back), point(ahead)),
        done: t < effectiveProgress,
      });
    }
    return out;
  }, [geom, effectiveProgress]);

  const lp = project?.vesselPlan?.loadingPort;
  const dp = project?.vesselPlan?.dischargePort;
  const ms = project?.vesselPlan?.milestones;
  const dischargeStops =
    project?.vesselPlan?.dischargeStops &&
    project.vesselPlan.dischargeStops.length > 0
      ? project.vesselPlan.dischargeStops
      : dp
        ? [dp]
        : [];

  const lpDefined = isPortDefined(project?.vesselPlan?.loadingPort);
  const dpDefined = isPortDefined(project?.vesselPlan?.dischargePort);
  const portsDefined = lpDefined && dpDefined;
  const missingPortKind: "both" | "loading" | "discharge" | null =
    project?.vesselPlan && !portsDefined
      ? !lpDefined && !dpDefined
        ? "both"
        : !lpDefined
          ? "loading"
          : "discharge"
      : null;

  const lpMarker = resolvePlaceMarker(project?.vesselPlan?.loadingPort);
  const dpMarker = resolvePlaceMarker(project?.vesselPlan?.dischargePort);
  const placeMode =
    !!project?.vesselPlan && !portsDefined && !!(lpMarker || dpMarker);

  return (
    <TooltipProvider delayDuration={200} disableHoverableContent>
      {
}
      <div className="@container/map relative h-full rounded-3xl overflow-hidden glass">
        <div className="absolute inset-0 z-[1]">
          {project && geom && portsDefined ? (
            <Map
              ref={mapRef}
              mapStyle={basemapFailed ? RASTER_FALLBACK_STYLE : DEFAULT_STYLE}
              initialViewState={{
                longitude: (geom.bbox[0] + geom.bbox[2]) / 2,
                latitude: (geom.bbox[1] + geom.bbox[3]) / 2,
                zoom: 2,
              }}
              attributionControl={false}
              cooperativeGestures={window.matchMedia("(pointer: coarse)").matches  }
              onLoad={() => setMapReady(true)}
              onError={(event) => {
                const message =
                  (event as unknown as { error?: Error }).error?.message ?? String(event)
                const isTransport =
                  message.includes("Failed to fetch") ||
                  message.includes("AJAXError") ||
                  message.includes("NetworkError")
                if (isTransport && !basemapFailed) {
                  console.warn(
                    "[map] basemap style unreachable, falling back to raster tiles:",
                    message,
                  )
                  setBasemapFailed(true)
                }
              }}
            >
              <Source id="route-full" type="geojson" data={geom.line}>
                {
}
                <Layer
                  id="route-remaining-casing"
                  type="line"
                  paint={{
                    "line-color": "rgb(255, 255, 255)",
                    "line-width": 6,
                    "line-opacity": 0.85,
                  }}
                />
                <Layer
                  id="route-remaining"
                  type="line"
                  paint={{
                    "line-color": routeColor.remain,
                    "line-width": 2.5,
                    "line-dasharray": [1.6, 2],
                    "line-opacity": 1,
                  }}
                />
              </Source>

              {completedLine && (
                <Source id="route-completed" type="geojson" data={completedLine}>
                  <Layer
                    id="route-completed-glow"
                    type="line"
                    paint={{
                      "line-color": routeColor.done,
                      "line-width": 9,
                      "line-blur": 6,
                      "line-opacity": 0.45,
                    }}
                  />
                  <Layer
                    id="route-completed-line"
                    type="line"
                    paint={{
                      "line-color": routeColor.done,
                      "line-width": 3.2,
                      "line-opacity": 1,
                    }}
                  />
                </Source>
              )}

              {lp && ms && (
                <Marker longitude={lp.lon} latitude={lp.lat} anchor="center">
                  {
}
                  <RichTooltip
                    icon={AnchorIcon}
                    title={lp.name}
                    lead={lp.country}
                    rows={[{ label: "LP-ETA", value: formatDate(ms.lpEta) }]}
                    side="top"
                    align="center"
                    width={260}
                    delayDuration={150}
                  >
                    <div>
                      <PortPin kind="loading" />
                    </div>
                  </RichTooltip>
                </Marker>
              )}

              {ms &&
                dischargeStops.map((stop, i) => {
                  const isFinal = i === dischargeStops.length - 1;
                  const multi = dischargeStops.length > 1;
                  const heading = `${multi ? `${i + 1}. ` : ""}${stop.name}`;
                  return (
                    <Marker
                      key={`dp-${i}-${stop.lon.toFixed(3)},${stop.lat.toFixed(3)}`}
                      longitude={stop.lon}
                      latitude={stop.lat}
                      anchor="center"
                    >
                      <RichTooltip
                        icon={AnchorIcon}
                        title={heading}
                        lead={stop.country}
                        rows={
                          isFinal
                            ? [{ label: "DP-ETA", value: formatDate(ms.dpEta) }]
                            : undefined
                        }
                        side="top"
                        align="center"
                        width={260}
                        delayDuration={150}
                      >
                        <div>
                          <PortPin
                            kind="discharge"
                            seq={multi ? i + 1 : undefined}
                          />
                        </div>
                      </RichTooltip>
                    </Marker>
                  );
                })}

              {
}
              {chevrons.map((c, i) => (
                <Marker
                  key={`chev-${i}`}
                  longitude={c.lon}
                  latitude={c.lat}
                  anchor="center"
                >
                  <DirectionChevron
                    bearingDeg={c.bearingDeg}
                    done={c.done}
                  />
                </Marker>
              ))}

              {position && effectiveProgress > 0.02 && effectiveProgress < 0.98 && project && (
                <Marker
                  longitude={position[0]}
                  latitude={position[1]}
                  anchor="center"
                >
                  <RichTooltip
                    icon={FerryBoatIcon}
                    title={project.vesselPlan!.vesselName}
                    lead={stageLabel(stage, t)}
                    rows={[
                      {
                        label: t("proj.map.timeline.progressLabel"),
                        value: `%${(effectiveProgress * 100).toFixed(0)}`,
                      },
                    ]}
                    side="top"
                    align="center"
                    width={260}
                    delayDuration={150}
                  >
                    <div>
                      <VesselMarker heading={headingDeg} accent={accent} />
                    </div>
                  </RichTooltip>
                </Marker>
              )}

              {
}
              <AttributionControl
                compact
                position="bottom-right"
                style={{
                  marginRight: 4,
                  marginBottom: 4,
                }}
              />
            </Map>
          ) : placeMode ? (
            <PlaceMarkersMap loading={lpMarker} discharge={dpMarker} />
          ) : (
            <EmptyState
              kind={
                !project
                  ? "no-selection"
                  : !project.vesselPlan
                    ? "no-vessel-plan"
                    : missingPortKind
                      ? "missing-port"
                      : "no-route"
              }
              projectNo={project?.projectNo}
              missingPortKind={missingPortKind}
              loadingPortName={
                project?.vesselPlan?.loadingPort?.name
              }
              dischargePortName={
                project?.vesselPlan?.dischargePort?.name
              }
            />
          )}
        </div>

        <div className="absolute top-3 left-3 z-[3] pointer-events-none max-w-[calc(100%-5rem)] flex flex-col items-start gap-2">
          <GlassPanel
            tone="strong"
            className="rounded-xl pointer-events-auto max-w-full"
            style={{
              boxShadow: `0 6px 18px -4px ${accent.ring}, inset 0 1px 0 0 var(--spec-highlight)`,
            }}
          >
            {
}
            <div className="px-3 py-2 flex flex-wrap items-center gap-x-2 gap-y-1 @max-md/map:flex-nowrap @max-md/map:overflow-x-auto @max-md/map:overscroll-x-contain @max-md/map:px-2.5 @max-md/map:py-1.5 @max-md/map:[scrollbar-width:none] @max-md/map:[&::-webkit-scrollbar]:hidden @max-md/map:[mask-image:linear-gradient(to_right,black_calc(100%-20px),transparent)]">
              <Compass
                className="size-3.5"
                style={{ color: accent.solid }}
                strokeWidth={2.5}
              />
              <span className="text-[0.8125rem] font-semibold tracking-tight @max-md/map:hidden">
                {t("proj.map.title")}
              </span>
              {project &&
                (() => {
                  const stageTone = STAGE_TONE[stage] ?? FALLBACK_STAGE_TONE;
                  const StageIcon = STAGE_ICON[stage] ?? Compass;
                  return (
                    <span
                      className="ml-1 inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-[0.65625rem] font-medium tracking-tight"
                      style={{
                        backgroundColor: stageTone.bg,
                        color: stageTone.text,
                        boxShadow: `inset 0 0 0 1px ${stageTone.border}`,
                      }}
                    >
                      <StageIcon
                        className="size-2.5 mr-1"
                        strokeWidth={2.5}
                      />
                      {stageLabel(stage, t)} · %
                      {(effectiveProgress * 100).toFixed(0)}
                    </span>
                  );
                })()}
              {project && <DurationPills project={project} />}
            </div>
          </GlassPanel>

        </div>

        { }
        {placeMode && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-[3] pointer-events-none">
            <GlassPanel tone="strong" className="rounded-full pointer-events-auto">
              <div className="flex items-center gap-1.5 px-3 py-1.5 text-[0.6875rem] font-medium text-[color-mix(in_oklab,var(--warning)_70%,var(--foreground))]">
                <MapPinOff className="size-3.5 shrink-0" strokeWidth={2.25} />
                <span className="whitespace-nowrap">
                  {t("proj.map.placeModeNote")}
                </span>
              </div>
            </GlassPanel>
          </div>
        )}

        {project && geom && portsDefined && (
          <div className="absolute top-3 right-3 z-[3] flex flex-col items-end gap-2 pointer-events-none">
            <GlassPanel tone="strong" className="rounded-xl pointer-events-auto">
              <div className="flex flex-col p-1">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => mapRef.current?.zoomIn({ duration: 250 })}
                      aria-label={t("proj.map.zoomIn")}
                    >
                      <Plus className="size-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side="left">{t("proj.map.zoomIn")}</TooltipContent>
                </Tooltip>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => mapRef.current?.zoomOut({ duration: 250 })}
                      aria-label={t("proj.map.zoomOut")}
                    >
                      <Minus className="size-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side="left">{t("proj.map.zoomOut")}</TooltipContent>
                </Tooltip>
                <div className="h-px bg-border my-0.5" />
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => fitToRoute(true)}
                      aria-label={t("proj.map.fitRoute")}
                    >
                      <Crosshair className="size-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side="left">{t("proj.map.fitRoute")}</TooltipContent>
                </Tooltip>
              </div>
            </GlassPanel>
          </div>
        )}

        {project?.vesselPlan && (
          <div className="absolute bottom-3 left-3 right-3 z-[3] flex flex-col gap-2 pointer-events-none">
            {timelineOpen && (
              <MilestoneStrip
                ms={project.vesselPlan.milestones}
                progress={effectiveProgress}
                stage={stage}
                onClose={() => setTimelineOpen(false)}
              />
            )}
            <div className="flex items-stretch gap-2">
              <PortChip
                kind="loading"
                name={project.vesselPlan.loadingPort.name}
                country={project.vesselPlan.loadingPort.country}
                date={project.vesselPlan.milestones.lpEta}
                dateLabel="LP-ETA"
              />
              <button
                type="button"
                onClick={() => setTimelineOpen((v) => !v)}
                aria-label={
                  timelineOpen
                    ? t("proj.map.timeline.toggleClose")
                    : t("proj.map.timeline.toggleOpen")
                }
                aria-expanded={timelineOpen}
                className={cn(
                  "group pointer-events-auto grid size-11 shrink-0 self-center place-items-center rounded-full",
                  "text-white transition-[transform,box-shadow] duration-200 ease-out",
                  "",
                  "focus-visible:outline-none",
                )}
                style={{
                  background: accent.gradient,
                  boxShadow: [
                    "inset 0 1px 0 0 rgba(255,255,255,0.30)",
                    "inset 0 -1px 0 0 rgba(0,0,0,0.10)",
                    "0 0 0 3px var(--card)",
                    "0 0 0 3.5px color-mix(in oklab, var(--foreground) 10%, transparent)",
                    timelineOpen
                      ? "0 0 0 7px color-mix(in oklab, var(--accent-grad-1) 26%, transparent)"
                      : "0 0 0 3.5px transparent",
                    "0 10px 22px -10px rgba(0,0,0,0.45)",
                  ].join(", "),
                }}
              >
                {
}
                <HugeiconsIcon
                  icon={ArrowDown01Icon}
                  size={17}
                  strokeWidth={2.2}
                  className={cn(
                    "transition-transform duration-300 ease-out",
                    timelineOpen ? "rotate-0" : "rotate-180",
                  )}
                />
              </button>
              {(() => {
                const dp = pickLatestDpMilestone(
                  project.vesselPlan.milestones
                );
                const stops = project.vesselPlan.dischargeStops;
                const multi = !!stops && stops.length > 1;
                const name = multi
                  ? stops!.map((s) => s.name).join(" → ")
                  : project.vesselPlan.dischargePort.name;
                const country = multi
                  ? Array.from(new Set(stops!.map((s) => s.country))).join(" · ")
                  : project.vesselPlan.dischargePort.country;
                return (
                  <PortChip
                    kind="discharge"
                    name={name}
                    country={country}
                    date={dp.date}
                    dateLabel={dp.label}
                  />
                );
              })()}
            </div>
          </div>
        )}
      </div>
    </TooltipProvider>
  );
}


function daysBetweenExclusive(
  startIso: string | null | undefined,
  endIso: string | null | undefined
): number | null {
  if (!startIso || !endIso) return null;
  const start = new Date(startIso).getTime();
  const end = new Date(endIso).getTime();
  if (!Number.isFinite(start) || !Number.isFinite(end)) return null;
  const span = Math.round((end - start) / 86_400_000);
  return Math.max(0, span - 1);
}

function operationDays(p: Project): number | null {
  const ms = p.vesselPlan?.milestones;
  if (!ms) return null;
  return daysBetweenExclusive(ms.lpEta, ms.dpEd);
}

function pillTone(token: string, bg: number, ring: number) {
  return {
    bg: `color-mix(in oklab, ${token} ${bg}%, transparent)`,
    ring: `color-mix(in oklab, ${token} ${ring}%, transparent)`,
    label: `color-mix(in oklab, ${token} 62%, var(--foreground))`,
    value: `color-mix(in oklab, ${token} 38%, var(--foreground))`,
  };
}

const PILL_TONES = {
  loading: pillTone("var(--warning)", 13, 34),
  discharge: pillTone("var(--success)", 13, 34),
  transit: pillTone("var(--brand-via)", 14, 35),
  operation: pillTone("var(--brand-deep)", 13, 32),
} as const;

function DurationPill({
  value,
  label,
  daySuffix,
  tone,
  title,
  Icon,
}: {
  value: number | null;
  label: string;
  daySuffix: string;
  tone: (typeof PILL_TONES)[keyof typeof PILL_TONES];
  title: string;
  Icon: LucideIcon;
}) {
  if (value == null) return null;
  return (
    <span
      className="ml-1 inline-flex items-center rounded-full px-2 py-0.5 text-[0.65625rem] font-medium tracking-tight"
      style={{
        backgroundColor: tone.bg,
        boxShadow: `inset 0 0 0 1px ${tone.ring}`,
      }}
      title={title}
    >
      <Icon
        className="size-2.5 mr-1"
        strokeWidth={2.5}
        style={{ color: tone.label }}
      />
      <span
        className="uppercase tracking-wider"
        style={{ color: tone.label }}
      >
        {label}
      </span>
      <span aria-hidden className="mx-1" style={{ color: tone.label, opacity: 0.4 }}>
        ·
      </span>
      <span
        className="font-semibold tabular-nums"
        style={{ color: tone.value }}
      >
        {value}{daySuffix}
      </span>
    </span>
  );
}

function DurationPills({ project }: { project: Project }) {
  const { t } = useLocale();
  const vp = project.vesselPlan;
  const loading = vp?.loadingDays ?? null;
  const transit = vp?.transferDays ?? null;
  const discharge = vp?.evacuationDays ?? null;
  const operation = operationDays(project);
  if (
    loading == null &&
    transit == null &&
    discharge == null &&
    operation == null
  ) {
    return null;
  }
  return (
    <>
      {
}
      <DurationPill
        value={loading}
        label={t("proj.map.pill.loading")}
        daySuffix={t("proj.map.pill.daySuffix")}
        tone={PILL_TONES.loading}
        Icon={ArrowDownToLine}
        title={t("proj.map.pill.loadingTitle").replace("{days}", String(loading))}
      />
      <DurationPill
        value={transit}
        label={t("proj.map.pill.transit")}
        daySuffix={t("proj.map.pill.daySuffix")}
        tone={PILL_TONES.transit}
        Icon={ShipIcon}
        title={t("proj.map.pill.transitTitle").replace("{days}", String(transit))}
      />
      <DurationPill
        value={discharge}
        label={t("proj.map.pill.discharge")}
        daySuffix={t("proj.map.pill.daySuffix")}
        tone={PILL_TONES.discharge}
        Icon={ArrowUpFromLine}
        title={t("proj.map.pill.dischargeTitle").replace("{days}", String(discharge))}
      />
      <DurationPill
        value={operation}
        label={t("proj.map.pill.operation")}
        daySuffix={t("proj.map.pill.daySuffix")}
        tone={PILL_TONES.operation}
        Icon={Hourglass}
        title={
          operation != null
            ? t("proj.map.pill.operationTitle").replace(
                "{days}",
                String(operation)
              )
            : ""
        }
      />
    </>
  );
}

function EmptyState({
  kind,
  projectNo,
  missingPortKind,
  loadingPortName,
  dischargePortName,
}: {
  kind: "no-selection" | "no-vessel-plan" | "no-route" | "missing-port";
  projectNo?: string;
  missingPortKind?: "both" | "loading" | "discharge" | null;
  loadingPortName?: string;
  dischargePortName?: string;
}) {
  const { t } = useLocale();
  if (kind === "missing-port") {
    return (
      <MissingPortEmptyState
        kind={missingPortKind ?? "both"}
        loadingPortName={loadingPortName}
        dischargePortName={dischargePortName}
        projectNo={projectNo}
      />
    );
  }
  const message =
    kind === "no-selection"
      ? t("proj.map.empty.selectProject")
      : kind === "no-vessel-plan"
        ? t("proj.map.empty.noVesselPlan")
        : t("proj.map.empty.noRoute");
  const sublabel =
    kind === "no-vessel-plan"
      ? t("proj.map.empty.noVesselPlanSub")
      : kind === "no-route"
        ? t("proj.map.empty.noRouteSub")
        : null;
  return (
    <div className="h-full grid place-items-center text-muted-foreground">
      <div className="text-center px-6 max-w-sm">
        <Compass className="size-10 mx-auto mb-2 opacity-50" />
        <p className="text-sm font-medium">{message}</p>
        {sublabel && (
          <p className="text-[0.6875rem] text-muted-foreground/80 mt-1.5 leading-relaxed">
            {sublabel}
          </p>
        )}
        {projectNo && (
          <p className="text-[0.625rem] font-mono text-muted-foreground/60 mt-2">
            {projectNo}
          </p>
        )}
      </div>
    </div>
  );
}

function MissingPortEmptyState({
  kind,
  loadingPortName,
  dischargePortName,
  projectNo,
}: {
  kind: "both" | "loading" | "discharge";
  loadingPortName?: string;
  dischargePortName?: string;
  projectNo?: string;
}) {
  const { t } = useLocale();
  const loadingMissing = kind === "both" || kind === "loading";
  const dischargeMissing = kind === "both" || kind === "discharge";
  const headline =
    kind === "both"
      ? t("proj.map.missing.both")
      : kind === "loading"
        ? t("proj.map.missing.loading")
        : t("proj.map.missing.discharge");
  return (
    <div className="h-full grid place-items-center px-6">
      <div className="w-full max-w-md text-center">
        <div className="inline-flex items-center justify-center size-12 rounded-2xl bg-warning/10 border border-warning/30 mb-3">
          <MapPinOff
            className="size-6 text-[color-mix(in_oklab,var(--warning)_70%,var(--foreground))]"
            strokeWidth={1.75}
          />
        </div>
        <p className="text-sm font-semibold text-foreground">{headline}</p>
        <p className="text-[0.71875rem] text-muted-foreground mt-1.5 leading-relaxed">
          {t("proj.map.missing.body")}
        </p>

        {
}
        <div className="mt-5 grid grid-cols-[1fr_auto_1fr] items-stretch gap-2">
          <PortSlot
            label={t("proj.map.slot.loading")}
            name={loadingPortName}
            missing={loadingMissing}
          />
          <div className="flex items-center justify-center text-muted-foreground/40 text-[0.6875rem]">
            <span className="-mx-1">→</span>
          </div>
          <PortSlot
            label={t("proj.map.slot.discharge")}
            name={dischargePortName}
            missing={dischargeMissing}
          />
        </div>

        {projectNo && (
          <p className="text-[0.625rem] font-mono text-muted-foreground/60 mt-4">
            {projectNo}
          </p>
        )}
      </div>
    </div>
  );
}

function PortSlot({
  label,
  name,
  missing,
}: {
  label: string;
  name?: string;
  missing: boolean;
}) {
  const { t } = useLocale();
  return (
    <div
      className={cn(
        "rounded-xl border px-3 py-2.5 text-left",
        missing
          ? "border-warning/30 bg-warning/[0.04]"
          : "border-foreground/15 bg-foreground/[0.025]"
      )}
    >
      <div
        className={cn(
          "text-[0.59375rem] font-semibold uppercase tracking-wider mb-1",
          missing
            ? "text-[color-mix(in_oklab,var(--warning)_70%,var(--foreground))]/80"
            : "text-muted-foreground"
        )}
      >
        {label}
      </div>
      <div className="flex items-center gap-1.5">
        {missing ? (
          <>
            <MapPinOff
              className="size-3.5 text-[color-mix(in_oklab,var(--warning)_70%,var(--foreground))]/70 shrink-0"
              strokeWidth={2}
            />
            <span className="text-[0.75rem] text-[color-mix(in_oklab,var(--warning)_70%,var(--foreground))]/85 font-medium italic">
              {t("proj.map.slot.missing")}
            </span>
          </>
        ) : (
          <>
            <MapPin
              className="size-3.5 text-foreground/60 shrink-0"
              strokeWidth={2}
            />
            <span className="text-[0.75rem] text-foreground/85 truncate">
              {name && name.length > 0 ? name : "—"}
            </span>
          </>
        )}
      </div>
    </div>
  );
}

function DirectionChevron({
  bearingDeg,
  done,
}: {
  bearingDeg: number;
  done: boolean;
}) {
  return (
    <div
      className="pointer-events-none"
      style={{
        transform: `rotate(${bearingDeg}deg)`,
        transformOrigin: "center",
        filter: done
          ? "drop-shadow(0 0 5px color-mix(in oklab, var(--brand-from) 55%, transparent)) drop-shadow(0 0 1px rgba(255,255,255,0.7))"
          : "drop-shadow(0 0 2px rgba(255,255,255,0.45))",
        color: done ? "var(--route-done)" : "var(--route-remain)",
      }}
    >
      <HugeiconsIcon
        icon={ArrowUp01Icon}
        size={done ? 16 : 14}
        strokeWidth={done ? 3 : 2.4}
      />
    </div>
  );
}

function PortPin({
  kind,
  seq,
}: {
  kind: "loading" | "discharge";
  seq?: number;
}) {
  const Icon = kind === "loading" ? Anchor : MapPin;
  const legToken = kind === "loading" ? "var(--warning)" : "var(--success)";
  return (
    <div className="relative">
      <span
        className="absolute inset-0 -m-2 rounded-full animate-ping"
        style={{
          backgroundColor: `color-mix(in oklab, ${legToken} 25%, transparent)`,
        }}
        aria-hidden
      />
      <div
        className="relative size-7 rounded-full grid place-items-center text-white border-2 shadow-md"
        style={{
          backgroundColor: legToken,
          borderColor: `color-mix(in oklab, ${legToken} 55%, white)`,
        }}
      >
        {typeof seq === "number" ? (
          <span className="text-[0.75rem] font-bold leading-none">{seq}</span>
        ) : (
          <Icon className="size-3.5" />
        )}
      </div>
    </div>
  );
}

function CountryPin({
  kind,
  label,
}: {
  kind: "loading" | "discharge";
  label: string;
}) {
  const isLoad = kind === "loading";
  const legToken = isLoad ? "var(--warning)" : "var(--success)";
  const ring = legToken;
  const bg = `color-mix(in oklab, ${legToken} 14%, transparent)`;
  const text = `color-mix(in oklab, ${legToken} 60%, black)`;
  const Icon = isLoad ? Anchor : MapPin;
  return (
    <div className="flex flex-col items-center">
      <div
        className="flex items-center gap-1 rounded-full px-2 py-1 shadow-md backdrop-blur-sm"
        style={{ background: bg, border: `1.5px dashed ${ring}`, color: text }}
      >
        <Icon className="size-3 shrink-0" strokeWidth={2.5} />
        <span className="text-[0.625rem] font-semibold whitespace-nowrap leading-none">
          {label}
        </span>
      </div>
      <div
        className="size-1.5 rounded-full mt-0.5"
        style={{ background: ring }}
        aria-hidden
      />
    </div>
  );
}

function PlacePin({
  marker,
  kind,
}: {
  marker: PlaceMarker;
  kind: "loading" | "discharge";
}) {
  const { t } = useLocale();
  const title = marker.precise
    ? `${marker.label}${marker.country ? ` · ${marker.country}` : ""}`
    : `${marker.label}\n${t("proj.map.marker.countryApprox")}`;
  return (
    <Marker
      longitude={marker.lon}
      latitude={marker.lat}
      anchor={marker.precise ? "center" : "bottom"}
    >
      <div title={title}>
        {marker.precise ? (
          <PortPin kind={kind} />
        ) : (
          <CountryPin kind={kind} label={marker.label} />
        )}
      </div>
    </Marker>
  );
}

function PlaceMarkersMap({
  loading,
  discharge,
}: {
  loading: PlaceMarker | null;
  discharge: PlaceMarker | null;
}) {
  const mapRef = React.useRef<MapRef>(null);
  const [ready, setReady] = React.useState(false);

  const lpKey = loading ? `${loading.lon},${loading.lat}` : "";
  const dpKey = discharge ? `${discharge.lon},${discharge.lat}` : "";

  const pts = [loading, discharge].filter(Boolean) as PlaceMarker[];
  const centerLon =
    pts.length > 0 ? pts.reduce((s, p) => s + p.lon, 0) / pts.length : 0;
  const centerLat =
    pts.length > 0 ? pts.reduce((s, p) => s + p.lat, 0) / pts.length : 0;

  const fit = React.useCallback(
    (animate: boolean) => {
      const map = mapRef.current;
      if (!map) return;
      const ms = [loading, discharge].filter(Boolean) as PlaceMarker[];
      if (ms.length >= 2) {
        const lons = ms.map((m) => m.lon);
        const lats = ms.map((m) => m.lat);
        map.fitBounds(
          [
            [Math.min(...lons), Math.min(...lats)],
            [Math.max(...lons), Math.max(...lats)],
          ],
          {
            padding: { top: 90, right: 70, bottom: 130, left: 70 },
            duration: animate ? 800 : 0,
            maxZoom: 5,
          }
        );
      } else if (ms.length === 1) {
        map.easeTo({
          center: [ms[0].lon, ms[0].lat],
          zoom: 4,
          duration: animate ? 800 : 0,
        });
      }
    },
    [lpKey, dpKey]
  );

  React.useEffect(() => {
    if (ready) fit(false);
  }, [ready, fit]);

  return (
    <Map
      ref={mapRef}
      mapStyle={DEFAULT_STYLE}
      initialViewState={{ longitude: centerLon, latitude: centerLat, zoom: 3 }}
      attributionControl={false}
      cooperativeGestures={window.matchMedia("(pointer: coarse)").matches  }
      onLoad={() => setReady(true)}
    >
      {loading && <PlacePin marker={loading} kind="loading" />}
      {discharge && <PlacePin marker={discharge} kind="discharge" />}
      <AttributionControl
        compact
        position="bottom-right"
        style={{ marginRight: 4, marginBottom: 4 }}
      />
    </Map>
  );
}

function VesselMarker({
  heading,
  accent,
}: {
  heading: number;
  accent: ReturnType<typeof useBrandAccent>;
}) {
  return (
    <div className="relative">
      { }
      <span
        className="absolute inset-0 -m-3 rounded-full blur-md animate-pulse"
        style={{ backgroundColor: accent.ring }}
      />
      <div
        className="relative size-9 rounded-full grid place-items-center text-white shadow-lg"
        style={{
          background: accent.gradient,
          boxShadow: `0 0 0 2px ${accent.ringStrong}, 0 6px 14px -4px ${accent.ring}, inset 0 1px 0 0 rgba(255,255,255,0.18)`,
          transform: `rotate(${heading}deg)`,
        }}
      >
        <ShipIcon
          className="size-4"
          style={{ transform: `rotate(${-heading}deg)` }}
        />
      </div>
    </div>
  );
}

function pickLatestDpMilestone(
  ms: NonNullable<Project["vesselPlan"]>["milestones"]
): { date: string | null; label: string } {
  if (ms.dpEd) return { date: ms.dpEd, label: "DP-ED" };
  if (ms.dpSd) return { date: ms.dpSd, label: "DP-SD" };
  if (ms.dpNorAccepted) return { date: ms.dpNorAccepted, label: "DP-NOR" };
  return { date: ms.dpEta, label: "DP-ETA" };
}

function PortChip({
  kind,
  name,
  country,
  date,
  dateLabel,
}: {
  kind: "loading" | "discharge";
  name: string;
  country: string;
  date: string | null;
  dateLabel: string;
}) {
  const { t } = useLocale();
  const Icon = kind === "loading" ? Anchor : MapPin;
  const legToken = kind === "loading" ? "var(--warning)" : "var(--success)";
  return (
    <GlassPanel tone="strong" className="@container rounded-2xl flex-1 min-w-0 pointer-events-auto">
      <div className="px-2.5 py-2 flex items-center gap-2">
        <div
          className="size-7 @[140px]:size-9 rounded-xl grid place-items-center shrink-0"
          style={{
            backgroundColor: `color-mix(in oklab, ${legToken} 15%, transparent)`,
            color: `color-mix(in oklab, ${legToken} 70%, var(--foreground))`,
          }}
        >
          <Icon className="size-3.5 @[140px]:size-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[0.625rem] uppercase tracking-wider text-muted-foreground">
            {kind === "loading" ? t("proj.map.chip.departure") : t("proj.map.chip.arrival")}
          </div>
          <div className="text-[0.75rem] font-semibold break-words line-clamp-2 leading-tight">{name}</div>
          <div className="text-[0.625rem] text-muted-foreground truncate">{country}</div>
        </div>
        <div className="text-right shrink-0 hidden @[160px]:block">
          <div className="text-[0.625rem] uppercase tracking-wider text-muted-foreground">
            {dateLabel}
          </div>
          <div className="text-xs font-medium">{formatDate(date)}</div>
        </div>
      </div>
    </GlassPanel>
  );
}

interface MilestoneStripProps {
  ms: Project["vesselPlan"] extends infer V
    ? V extends { milestones: infer M }
      ? M
      : never
    : never;
  progress: number;
  stage: string;
  onClose: () => void;
}

function MilestoneStrip({ ms, progress, stage, onClose }: MilestoneStripProps) {
  const { t } = useLocale();
  const steps: Array<{
    key: string;
    label: string;
    date: string | null;
    tooltipTitle: string;
    tooltipBody: string;
  }> = [
    {
      key: "lpEta",
      label: "LP-ETA",
      date: ms.lpEta,
      tooltipTitle: t("proj.map.ms.lpEta.title"),
      tooltipBody: t("proj.map.ms.lpEta.body"),
    },
    {
      key: "lpNor",
      label: "LP-NOR",
      date: ms.lpNorAccepted,
      tooltipTitle: t("proj.map.ms.lpNor.title"),
      tooltipBody: t("proj.map.ms.lpNor.body"),
    },
    {
      key: "lpSd",
      label: "LP-SD",
      date: ms.lpSd,
      tooltipTitle: t("proj.map.ms.lpSd.title"),
      tooltipBody: t("proj.map.ms.lpSd.body"),
    },
    {
      key: "lpEd",
      label: "LP-ED",
      date: ms.lpEd,
      tooltipTitle: t("proj.map.ms.lpEd.title"),
      tooltipBody: t("proj.map.ms.lpEd.body"),
    },
    {
      key: "bl",
      label: "BL",
      date: ms.blDate,
      tooltipTitle: t("proj.map.ms.bl.title"),
      tooltipBody: t("proj.map.ms.bl.body"),
    },
    {
      key: "dpEta",
      label: "DP-ETA",
      date: ms.dpEta,
      tooltipTitle: t("proj.map.ms.dpEta.title"),
      tooltipBody: t("proj.map.ms.dpEta.body"),
    },
    {
      key: "dpNor",
      label: "DP-NOR",
      date: ms.dpNorAccepted,
      tooltipTitle: t("proj.map.ms.dpNor.title"),
      tooltipBody: t("proj.map.ms.dpNor.body"),
    },
    {
      key: "dpSd",
      label: "DP-SD",
      date: ms.dpSd,
      tooltipTitle: t("proj.map.ms.dpSd.title"),
      tooltipBody: t("proj.map.ms.dpSd.body"),
    },
    {
      key: "dpEd",
      label: "DP-ED",
      date: ms.dpEd,
      tooltipTitle: t("proj.map.ms.dpEd.title"),
      tooltipBody: t("proj.map.ms.dpEd.body"),
    },
  ];
  const completedCount = steps.filter((s) => s.date).length;
  const pct = Math.round(progress * 100);

  const lastDone = [...steps].reverse().find((x) => x.date) ?? null;
  const nextStep = steps.find((x) => !x.date) ?? null;
  const [expanded, setExpanded] = React.useState(false);

  return (
    <GlassPanel
      tone="strong"
      className="rounded-2xl pointer-events-auto animate-in fade-in-0 slide-in-from-bottom-2 duration-300"
    >
      <div className="px-3 pt-2.5 pb-3">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <span className="text-[0.625rem] uppercase tracking-wider text-muted-foreground">
              {t("proj.map.timeline.title")}
            </span>
            <span className="text-[0.625rem] font-semibold text-foreground/80 tabular-nums">
              {completedCount} / {steps.length}
            </span>
            <span className="text-[0.625rem] text-muted-foreground">·</span>
            <span className="text-[0.625rem] font-semibold text-[color-mix(in_oklab,var(--success)_70%,var(--foreground))] tabular-nums">
              %{pct} · {stageLabel(stage, t)}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("proj.map.timeline.close")}
            className="text-muted-foreground hover:text-foreground transition-colors"
          >
            <X className="size-3.5" />
          </button>
        </div>

        {
}
        {
}
        <div className="@md/map:hidden">
          <div className="flex items-center gap-1" aria-hidden="true">
            {steps.map((st, i) => {
              const done = !!st.date;
              const nextDone = i < steps.length - 1 && !!steps[i + 1].date;
              return (
                <div
                  key={st.key}
                  className={cn(
                    "h-1.5 flex-1 rounded-full",
                    done
                      ? done && !nextDone
                        ? "bg-gradient-to-r from-success to-success/70"
                        : "bg-success"
                      : "bg-muted",
                  )}
                />
              );
            })}
          </div>
          <div className="mt-2 flex items-center justify-between gap-2 text-[0.6875rem]">
            <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
              {lastDone && (
                <span className="inline-flex items-center gap-1 whitespace-nowrap">
                  <Check className="size-3 text-success" strokeWidth={3} />
                  <span className="font-semibold">{lastDone.label}</span>
                  <span className="tabular-nums text-muted-foreground">
                    {formatDate(lastDone.date!)}
                  </span>
                </span>
              )}
              {nextStep && (
                <span className="inline-flex items-center gap-1 whitespace-nowrap text-muted-foreground">
                  <span aria-hidden="true">→</span>
                  <span className="font-semibold text-foreground/80">
                    {t("proj.map.timeline.next")} {nextStep.label}
                  </span>
                  {nextStep.date ? (
                    <span className="tabular-nums">{formatDate(nextStep.date)}</span>
                  ) : (
                    <span>—</span>
                  )}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              aria-expanded={expanded}
              className="shrink-0 rounded-md px-1.5 py-0.5 text-[0.6875rem] font-semibold text-foreground/70 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {expanded ? t("proj.map.timeline.hideAll") : t("proj.map.timeline.showAll")}
            </button>
          </div>
          {expanded && (
            <ul className="mt-2 max-h-[30dvh] space-y-0.5 overflow-y-auto overscroll-contain border-t border-border/60 pt-2">
              {steps.map((st) => {
                const done = !!st.date;
                return (
                  <li
                    key={st.key}
                    className="flex items-center gap-2 rounded-md px-1 py-1 text-[0.71875rem]"
                  >
                    <span
                      className={cn(
                        "grid size-4 shrink-0 place-items-center rounded-full",
                        done
                          ? "bg-success text-[var(--success-foreground)]"
                          : "border border-border bg-muted text-muted-foreground/60",
                      )}
                    >
                      {done ? (
                        <Check className="size-2.5" strokeWidth={3} />
                      ) : (
                        <Clock className="size-2.5" strokeWidth={2.5} />
                      )}
                    </span>
                    <span className={cn("w-14 shrink-0 font-semibold uppercase tracking-wide", done ? "text-foreground" : "text-muted-foreground")}>
                      {st.label}
                    </span>
                    {
}
                    <span className="min-w-0 flex-1 truncate text-muted-foreground">
                      {st.tooltipTitle}
                    </span>
                    <span className={cn("shrink-0 tabular-nums", done ? "text-foreground/80" : "text-muted-foreground/60")}>
                      {st.date ? formatDate(st.date) : "—"}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <TooltipProvider delayDuration={150}>
          <div className="hidden items-stretch gap-1 @md/map:flex">
            {steps.map((s, i) => {
              const done = !!s.date;
              const nextDone = i < steps.length - 1 && !!steps[i + 1].date;
              const isCurrent = done && !nextDone;
              return (
                <RichTooltip
                  key={s.key}
                  icon={Calendar03Icon}
                  title={`${s.label} · ${s.tooltipTitle}`}
                  lead={s.tooltipBody}
                  rows={[
                    {
                      label: t("proj.map.timeline.dateLabel"),
                      value: s.date ? formatDate(s.date) : t("proj.map.timeline.dateMissing"),
                    },
                  ]}
                  side="top"
                  align="center"
                  width={300}
                  delayDuration={150}
                >
                    <div
                      className="flex-1 min-w-0 flex flex-col items-center gap-1.5 cursor-help focus:outline-none rounded-md focus-visible:ring-2 focus-visible:ring-ring"
                      tabIndex={0}
                      aria-label={`${s.label} — ${s.tooltipTitle}`}
                    >
                      <div className="relative w-full flex items-center">
                        <div
                          className={cn(
                            "h-1.5 flex-1 rounded-full transition-colors",
                            done
                              ? isCurrent
                                ? "bg-gradient-to-r from-success to-success/70"
                                : "bg-success"
                              : "bg-muted"
                          )}
                        />
                        <div
                          className={cn(
                            "ml-1 size-4 shrink-0 rounded-full grid place-items-center transition-colors",
                            done
                              ? "bg-success text-[var(--success-foreground)]"
                              : "bg-muted text-muted-foreground/60 border border-border"
                          )}
                        >
                          {done ? (
                            <Check className="size-2.5" strokeWidth={3} />
                          ) : (
                            <Clock className="size-2.5" strokeWidth={2.5} />
                          )}
                        </div>
                      </div>
                      <div className="text-center min-w-0 w-full">
                        <div
                          className={cn(
                            "text-[0.5625rem] font-semibold uppercase tracking-wider truncate",
                            done ? "text-foreground" : "text-muted-foreground"
                          )}
                        >
                          {s.label}
                        </div>
                        <div
                          className={cn(
                            "text-[0.5625rem] tabular-nums truncate",
                            done
                              ? "text-muted-foreground"
                              : "text-muted-foreground/60"
                          )}
                        >
                          {s.date ? formatDate(s.date) : "—"}
                        </div>
                      </div>
                    </div>
                </RichTooltip>
              );
            })}
          </div>
        </TooltipProvider>
      </div>
    </GlassPanel>
  );
}
