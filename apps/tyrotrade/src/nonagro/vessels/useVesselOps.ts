import * as React from "react";
import { scopeProjectsBySegment } from "@/access";
import type { Project } from "@/freight/lib/dataverse/entities";
import { periodWindow } from "@/freight/lib/dashboard/periods";
import {
  applyProjectFilter,
  extractAvailableOptions,
  makeEmptyFilters,
  VESSEL_OPS_DEFAULT_STATUSES,
  type ProjectFilterState,
} from "@/freight/lib/filters/projectFilters";
import { usePendingPayments } from "@/freight/hooks/usePendingPayments";
import { useProjects } from "@/freight/hooks/useProjects";
import { DEMURRAGE_TRADER, useVesselDemurrage } from "@/freight/hooks/useVesselDemurrage";
import { useVesselDetention } from "@/freight/hooks/useVesselDetention";
import { useAccess } from "@/hooks/useAccess";
import { buildVesselExposure } from "@/nonagro/overview/model";
import { useVesselsLive } from "@/nonagro/surface";
import { buildVoyages, isoDay, rank } from "./model";

const NO_PROJECTS: Project[] = [];

/** Maruziyeti izlenen trader: demuraj, detention ve ödeme bekleyen kartları yalnız onu kapsar. */
function tracked(p: Project): boolean {
  return p.traderNo === DEMURRAGE_TRADER || p.mainTraderNo === DEMURRAGE_TRADER;
}

/** "Bugün" dakikada bir ilerler; sayfa gece yarısını geçerse ETA ve bekleme günleri tazelenir. */
function useNow(): Date {
  const [now, setNow] = React.useState(() => new Date());
  React.useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

export type ExposureState = "ready" | "loading" | "error";

/**
 * tyroEnergy Vessel Ops'un verisi. Sefer kümesi Sefer Takibi'yle aynı yoldan gelir: ayna →
 * segment kapsamı → süzgeç (varsayılan açık seferler). Maruziyet E.M Bakış'ın toplu kaynaklarından
 * (ödeme bekleyen, demuraj, detention) sefer başına birleştirilir; sayfa açık kaldıkça tazelenir.
 */
export function useVesselOps() {
  const { projects: allProjects, isEmpty } = useProjects();
  const access = useAccess();
  const scoped = React.useMemo(() => scopeProjectsBySegment(allProjects, access) as Project[], [allProjects, access]);
  const now = useNow();
  const today = isoDay(now);
  const live = useVesselsLive();

  const [filters, setFilters] = React.useState<ProjectFilterState>(() => ({
    ...makeEmptyFilters({ includeWithoutShipPlan: true, period: "all" }),
    voyageStatuses: new Set<string>(VESSEL_OPS_DEFAULT_STATUSES),
  }));
  // Veri bağlı değilken (`useVesselsLive`) ekran boş sefer kümesiyle kurulur; seçiciler aynı.
  const source = live ? scoped : NO_PROJECTS;
  const filtered = React.useMemo(() => applyProjectFilter(source, filters, now), [source, filters, now]);
  const segmentOptions = React.useMemo(
    () => extractAvailableOptions(applyProjectFilter(source, { ...filters, segments: new Set<string>() }, now)).segments,
    [source, filters, now],
  );

  const pending = usePendingPayments();
  const win = React.useMemo(
    () => periodWindow(filters.period, filters.fyKey, new Date()),
    [filters.period, filters.fyKey],
  );
  const demurrage = useVesselDemurrage(win);
  const detention = useVesselDetention(win);
  const exposure = React.useMemo(
    () =>
      buildVesselExposure({
        dem: demurrage.rows.map((r) => ({ projectNo: r.projectNo, label: r.label, usd: r.totalUsd })),
        det: detention.rows.map((r) => ({ projectNo: r.projectNo, label: r.label, usd: r.totalUsd })),
        pay: pending.rows.map((r) => ({ projectNo: r.projectNo, label: r.label, usd: r.balance ?? 0, days: r.docDays })),
      }),
    [demurrage.rows, detention.rows, pending.rows],
  );
  const exposureState: ExposureState = !live
    ? "ready"
    : demurrage.error
      ? "error"
      : !demurrage.fetchedAt || !detention.ready
        ? "loading"
        : "ready";

  const voyages = React.useMemo(() => buildVoyages(filtered, exposure, tracked, now), [filtered, exposure, now]);
  const ranked = React.useMemo(() => rank(voyages, today), [voyages, today]);
  const segments = React.useMemo(() => new Set(voyages.map((v) => v.segment).filter(Boolean)).size, [voyages]);

  return {
    // Boş ayna "veri yenile" ekranı ister; veri bağlı değilken ekran yine kendi biçimiyle görünür.
    isEmpty: live && isEmpty,
    blank: !live,
    // Kişiye segment atanmamış: liste süzgeçten değil yetkiden boş ("soramadık ≠ veri yok").
    noScope: access.vesselSegments !== "all" && access.vesselSegments.size === 0,
    scoped,
    filters,
    setFilters,
    segmentOptions,
    voyages,
    ranked,
    segments,
    today,
    now,
    exposureState,
    // Sürmekte olan hesap ikinci kez başlatılmaz: çark artık ayna bitince duruyor ve Yenile'ye
    // yeniden basılabiliyor.
    refreshExposure: () => {
      if (!demurrage.isFetching) demurrage.refresh();
      if (!detention.billedFetching) detention.refresh();
    },
  };
}

export type VesselOps = ReturnType<typeof useVesselOps>;
