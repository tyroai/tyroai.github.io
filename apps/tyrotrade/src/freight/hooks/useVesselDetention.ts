import * as React from "react";
import { getDataverseClient } from "@/freight/lib/dataverse";
import { readCache, writeCache } from "@/freight/lib/storage/entityCache";
import {
  fetchVesselDetentionInvoices,
  type DemurrageWindow,
  type DetentionInvoiceRow,
} from "@/freight/lib/dataverse/demurrage";
import { parseDetention } from "@/freight/lib/detentionNotes";
import { ExposureOverrideContext } from "@/freight/data/exposureSource";
import {
  DEMURRAGE_TRADER,
  PROJECT_ENTITY_SET,
  SHIP_ENTITY_SET,
  STALE_AFTER_MS,
  SUBPROJECT_ENTITY_SET,
  buildLabelLookup,
  buildTraderLookup,
  readStr,
  useCacheFingerprint,
  type VesselDemurrageRow,
} from "@/freight/hooks/useVesselDemurrage";

const INVOICE_CACHE = "vesselDetentionInvoices_v1";

const MATCH_TOLERANCE_USD = 1;

export interface VesselDetentionRow extends VesselDemurrageRow {
  billedUsd: number;
}

export interface VesselDetention {
  rows: VesselDetentionRow[];
  totalUsd: number;
  count: number;
  ready: boolean;
  billedFetchedAt: string | null;
  billedFetching: boolean;
  billedError: string | null;
  refresh: () => void;
}

const SIDES = [
  {
    field: "mserp_dmodemurragereasondesc",
    dates: ["mserp_dmoloadenddate", "mserp_dmodeparturedatebl"],
  },
  {
    field: "mserp_dmodischargedemurragedesc",
    dates: ["mserp_dmodischargeenddate", "mserp_arrivaldate"],
  },
] as const;

interface Item {
  usd: number;
  date: string | null;
  billed: boolean;
}

export function useVesselDetention(
  period?: DemurrageWindow | null
): VesselDetention {
  const from = period?.from ?? null;
  const to = period?.to ?? null;
  const fpShip = useCacheFingerprint(SHIP_ENTITY_SET);
  const fpProjects = useCacheFingerprint(PROJECT_ENTITY_SET);
  const fpSubProjects = useCacheFingerprint(SUBPROJECT_ENTITY_SET);
  const fpInvoices = useCacheFingerprint(INVOICE_CACHE);

  const [billedFetching, setBilledFetching] = React.useState(false);
  const [billedError, setBilledError] = React.useState<string | null>(null);

  const override = React.useContext(ExposureOverrideContext);

  const invoiceSnapshot = React.useMemo(() => {
    if (override) return { rows: override.detention, fetchedAt: override.fetchedAt };
    const cached = readCache<DetentionInvoiceRow>(INVOICE_CACHE);
    return {
      rows: cached?.value ?? [],
      fetchedAt: cached?.fetchedAt ?? null,
    };
  }, [fpInvoices, override]);

  const runFetch = React.useCallback(async () => {
    setBilledFetching(true);
    setBilledError(null);
    try {
      const rows = await fetchVesselDetentionInvoices(getDataverseClient());
      writeCache(INVOICE_CACHE, {
        fetchedAt: new Date().toISOString(),
        value: rows,
      });
    } catch (err) {
      console.warn("[useVesselDetention] fetch failed:", err);
      setBilledError(err instanceof Error ? err.message : String(err));
    } finally {
      setBilledFetching(false);
    }
  }, []);

  const autoRanRef = React.useRef(false);
  React.useEffect(() => {
    if (override) return;
    if (autoRanRef.current) return;
    const { fetchedAt } = invoiceSnapshot;
    const fresh =
      fetchedAt != null &&
      Date.now() - new Date(fetchedAt).getTime() < STALE_AFTER_MS;
    if (fresh) return;
    const id = window.setTimeout(() => {
      autoRanRef.current = true;
      void runFetch();
    }, 0);
    return () => window.clearTimeout(id);
  }, [invoiceSnapshot, runFetch, override]);

  const model = React.useMemo(() => {
    const shipCache = readCache<Record<string, unknown>>(SHIP_ENTITY_SET);
    return {
      ...composeDetention({
        shipRows: override?.shipRows ?? shipCache?.value ?? [],
        projectRows:
          readCache<Record<string, unknown>>(PROJECT_ENTITY_SET)?.value ?? [],
        subProjectRows:
          readCache<Record<string, unknown>>(SUBPROJECT_ENTITY_SET)?.value ??
          [],
        invoices: invoiceSnapshot.rows,
        from,
        to,
      }),
      ready: override != null || shipCache != null,
    };
  }, [fpShip, fpProjects, fpSubProjects, invoiceSnapshot, from, to, override]);

  return {
    ...model,
    billedFetchedAt: invoiceSnapshot.fetchedAt,
    billedFetching: override ? false : billedFetching,
    billedError: override ? null : billedError,
    refresh: React.useCallback(
      () => (override ? override.reload() : void runFetch()),
      [runFetch, override]
    ),
  };
}

export function composeDetention(input: {
  shipRows: Record<string, unknown>[];
  projectRows: Record<string, unknown>[];
  subProjectRows: Record<string, unknown>[];
  invoices: DetentionInvoiceRow[];
  from: string | null;
  to: string | null;
}): Pick<VesselDetention, "rows" | "totalUsd" | "count"> {
  const { shipRows, invoices, from, to } = input;
  const traders = buildTraderLookup(input.projectRows, input.subProjectRows);
  const inScope = (projectNo: string) => {
    const trader = traders.get(projectNo);
    return (
      trader?.traderNo === DEMURRAGE_TRADER ||
      trader?.mainTraderNo === DEMURRAGE_TRADER
    );
  };
  const labels = buildLabelLookup(
    shipRows,
    input.projectRows,
    input.subProjectRows
  );

  const notesByProject = new Map<string, Item[]>();
  const skipped: string[] = [];
  for (const s of shipRows) {
    const projectNo = readStr(s, "mserp_dmoshipprojid").trim();
    if (!projectNo || !inScope(projectNo)) continue;
    for (const side of SIDES) {
      const parsed = parseDetention(readStr(s, side.field));
      skipped.push(...parsed.skipped.map((m) => `${projectNo}: ${m}`));
      if (parsed.amounts.length === 0) continue;
      const date = firstLocalDate(s, side.dates);
      const list = notesByProject.get(projectNo) ?? [];
      for (const a of parsed.amounts) {
        list.push({ usd: a.usd, date, billed: false });
      }
      notesByProject.set(projectNo, list);
    }
  }
  if (skipped.length > 0) {
    console.warn("[detention] USD dışı tutar sayılmadı:", skipped);
  }

  const billedByProject = new Map<string, Item[]>();
  for (const inv of invoices) {
    if (!inScope(inv.projectNo)) continue;
    const list = billedByProject.get(inv.projectNo) ?? [];
    list.push({
      usd: inv.usd,
      date: inv.date?.slice(0, 10) ?? null,
      billed: true,
    });
    billedByProject.set(inv.projectNo, list);
  }

  const rows: VesselDetentionRow[] = [];
  const matched: string[] = [];
  const projects = new Set([
    ...notesByProject.keys(),
    ...billedByProject.keys(),
  ]);
  for (const projectNo of projects) {
    const billed = billedByProject.get(projectNo) ?? [];
    const notes = dropBilledNotes(
      notesByProject.get(projectNo) ?? [],
      billed,
      (usd) => matched.push(`${projectNo}: ${usd}`)
    );
    let totalUsd = 0;
    let billedUsd = 0;
    let lineCount = 0;
    let latestDate: string | null = null;
    for (const it of [...billed, ...notes]) {
      if (!inWindow(it.date, from, to)) continue;
      totalUsd += it.usd;
      if (it.billed) billedUsd += it.usd;
      lineCount += 1;
      if (it.date && (!latestDate || it.date > latestDate)) {
        latestDate = it.date;
      }
    }
    if (!(totalUsd > 0)) continue;
    rows.push({
      projectNo,
      label: labels.get(projectNo) ?? "",
      totalUsd,
      billedUsd,
      lineCount,
      latestDate,
    });
  }
  if (matched.length > 0) {
    console.info("[detention] faturalanmış not (sayılmadı):", matched);
  }
  rows.sort((a, b) => b.totalUsd - a.totalUsd);
  return {
    rows,
    totalUsd: rows.reduce((sum, r) => sum + r.totalUsd, 0),
    count: rows.length,
  };
}

function dropBilledNotes(
  notes: Item[],
  billed: Item[],
  onMatch: (usd: number) => void
): Item[] {
  if (notes.length === 0 || billed.length === 0) return notes;
  const free = billed.map((b) => b.usd);
  const kept: Item[] = [];
  for (const n of notes) {
    const i = free.findIndex(
      (usd) => !Number.isNaN(usd) && Math.abs(usd - n.usd) <= MATCH_TOLERANCE_USD
    );
    if (i >= 0) {
      free[i] = Number.NaN;
      onMatch(n.usd);
    } else {
      kept.push(n);
    }
  }
  const rest = free.filter((usd) => !Number.isNaN(usd));
  if (rest.length < 2) return kept;
  const restSum = rest.reduce((s, usd) => s + usd, 0);
  return kept.filter((n) => {
    if (Math.abs(n.usd - restSum) > MATCH_TOLERANCE_USD) return true;
    onMatch(n.usd);
    return false;
  });
}

function firstLocalDate(
  s: Record<string, unknown>,
  fields: readonly string[]
): string | null {
  for (const f of fields) {
    const raw = readStr(s, f).trim();
    if (!raw) continue;
    const d = new Date(raw);
    if (Number.isNaN(d.getTime()) || d.getFullYear() < 2000) continue;
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${d.getFullYear()}-${m}-${day}`;
  }
  return null;
}

function inWindow(
  date: string | null,
  from: string | null,
  to: string | null
): boolean {
  if (!from || !to) return true;
  if (!date) return false;
  return date >= from && date <= to;
}
