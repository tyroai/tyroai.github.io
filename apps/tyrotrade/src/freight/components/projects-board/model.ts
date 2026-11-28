import { erpDay } from "@/freight/lib/erpDate";
import { getFormattedValue } from "@/freight/lib/dataverse/formatted";
import { statusTone } from "@/freight/lib/dataverse/cellFormat";

/**
 * Projeler (yeni tasarım) saf mantığı: segment grupları, özet kartının sayıları ve mercekler.
 * Girdi Projeler sayfasının ham proje satırlarıdır (süzgeç ve arama uygulanmış); sayılar bu
 * satırlardan sayılır, tutar hesaplanmaz. "Gemi planı yok" çekmecedeki Gemi planı sekmesiyle
 * aynı kaynağa (gemi aynası) bakar: iki yüzey aynı projeyi farklı saymaz.
 */

export type Row = Record<string, unknown>;
export type Lens = "month" | "noShip" | "closed";

/** Segmenti boş projelerin grubu. */
export const NO_SEGMENT = "";
/** Şeritte ilk STRIP_MAX segmentten sonrakilerin toplandığı dilim. */
export const OTHER = "\u0000other";
export const STRIP_MAX = 5;

/** Gruplu tablonun kolonları: proje tablosunun kolonları, segment hariç (segment grubun başlığında). */
export const BOARD_COLUMNS = [
  "mserp_projid",
  "mserp_projname",
  "mserp_status",
  "mserp_executionperiod",
  "mserp_contractdate",
  "mserp_maintraderid",
  "mserp_traderid",
  "mserp_dlvterm",
  "mserp_projgroupid",
  "mserp_currencycode",
] as const;

export const projId = (r: Row): string => String(r["mserp_projid"] ?? "");
export const segmentOf = (r: Row): string => String(r["mserp_tryprojectsegment"] ?? "").trim();

/** Durumun ekrandaki adı (Dataverse'in biçimli değeri). */
export function statusLabel(r: Row): string {
  return getFormattedValue(r, "mserp_status") ?? "";
}

/** Durumu bilinmeyen proje ne açık ne kapanmış sayılır. */
export const isOpen = (r: Row): boolean => {
  const l = statusLabel(r);
  return l !== "" && statusTone(l) === "open";
};
export const isClosed = (r: Row): boolean => {
  const l = statusLabel(r);
  return l !== "" && statusTone(l) === "closed";
};

/** Gemi planı satırı olan proje numaraları. */
export function plannedProjects(shipRows: readonly Row[]): Set<string> {
  const out = new Set<string>();
  for (const r of shipRows) {
    const id = String(r["mserp_tryshipprojid"] ?? "");
    if (id) out.add(id);
  }
  return out;
}

/** `YYYY-MM` (İstanbul ayı). */
export function monthOf(v: unknown): string | null {
  return erpDay(v)?.slice(0, 7) ?? null;
}
export function currentMonth(now: Date = new Date()): string {
  return monthOf(now.toISOString()) ?? now.toISOString().slice(0, 7);
}

export interface LensContext {
  month: string;
  planned: ReadonlySet<string>;
}

export function lensTest(lens: Lens, ctx: LensContext): (r: Row) => boolean {
  if (lens === "month") return (r) => monthOf(r["mserp_executionperiod"]) === ctx.month;
  if (lens === "noShip") return (r) => isOpen(r) && !ctx.planned.has(projId(r));
  return isClosed;
}

export interface SegmentPart {
  key: string;
  n: number;
  open: number;
}

function bySize(a: SegmentPart, b: SegmentPart): number {
  if (a.key === NO_SEGMENT) return 1;
  if (b.key === NO_SEGMENT) return -1;
  return b.n - a.n || a.key.localeCompare(b.key, "tr");
}

/** Segment başına proje ve açık proje sayısı; büyükten küçüğe, segmentsiz en sonda. */
export function segmentParts(rows: readonly Row[]): SegmentPart[] {
  const map = new Map<string, SegmentPart>();
  for (const r of rows) {
    const key = segmentOf(r);
    const p = map.get(key) ?? { key, n: 0, open: 0 };
    p.n += 1;
    if (isOpen(r)) p.open += 1;
    map.set(key, p);
  }
  return [...map.values()].sort(bySize);
}

/** Şeridin dilimleri: ilk `max` segment, kalanı tek "Diğer" diliminde. */
export function stripParts(parts: readonly SegmentPart[], max = STRIP_MAX): SegmentPart[] {
  if (parts.length <= max + 1) return [...parts];
  const head = parts.slice(0, max);
  const rest = parts.slice(max);
  return [...head, { key: OTHER, n: rest.reduce((a, p) => a + p.n, 0), open: rest.reduce((a, p) => a + p.open, 0) }];
}

/** Segment merceği: tek segment ya da "Diğer" (şeritte adı yazmayan segmentler). */
export function segmentTest(seg: string, strip: readonly SegmentPart[]): (r: Row) => boolean {
  if (seg !== OTHER) return (r) => segmentOf(r) === seg;
  const named = new Set(strip.filter((p) => p.key !== OTHER).map((p) => p.key));
  return (r) => !named.has(segmentOf(r));
}

export interface Summary {
  total: number;
  open: number;
  closed: number;
  month: number;
  /** Gemi planı olmayan açık projeler, sözleşmesi en eski olan önce. */
  noShip: Row[];
  segments: SegmentPart[];
}

export function summarize(rows: readonly Row[], ctx: LensContext): Summary {
  const inMonth = lensTest("month", ctx);
  const noShipTest = lensTest("noShip", ctx);
  let open = 0;
  let closed = 0;
  let month = 0;
  const noShip: Row[] = [];
  for (const r of rows) {
    if (isOpen(r)) open += 1;
    if (isClosed(r)) closed += 1;
    if (inMonth(r)) month += 1;
    if (noShipTest(r)) noShip.push(r);
  }
  const contract = (r: Row) => erpDay(r["mserp_contractdate"]) ?? "9999";
  noShip.sort((a, b) => contract(a).localeCompare(contract(b)));
  return { total: rows.length, open, closed, month, noShip, segments: segmentParts(rows) };
}

export interface Group {
  key: string;
  rows: Row[];
  open: number;
}

/** Satırları segmente göre gruplar; grup sırası şeritle aynı, grup içi sıra gelen sıra. */
export function groupBySegment(rows: readonly Row[]): Group[] {
  const map = new Map<string, Row[]>();
  for (const r of rows) {
    const key = segmentOf(r);
    const list = map.get(key);
    if (list) list.push(r);
    else map.set(key, [r]);
  }
  return segmentParts(rows).map((p) => ({ key: p.key, rows: map.get(p.key) ?? [], open: p.open }));
}

/** Klavyenin gezdiği sıra: açık grupların satırları, ekrandaki sırayla. */
export function navOrder(groups: readonly Group[], collapsed: ReadonlySet<string>): string[] {
  return groups.filter((g) => !collapsed.has(g.key)).flatMap((g) => g.rows.map(projId));
}

/** Sayfa başına proje seçenekleri; ilki varsayılan. */
export const PAGE_SIZES = [25, 50, 100] as const;

export interface PageGroup {
  group: Group;
  rows: Row[];
  /** Grup önceki sayfada başladı: başlık "devam" diye tekrarlanır. */
  continued: boolean;
}

/**
 * Sayfalara böler: her sayfada en çok `size` proje satırı. Grup başlığı satır sayılmaz; sayfa
 * sınırını aşan grubun başlığı yeni sayfada tekrarlanır. Kapalı grup yalnız başlığıyla durur.
 */
export function paginate(groups: readonly Group[], collapsed: ReadonlySet<string>, size: number): PageGroup[][] {
  const pages: PageGroup[][] = [[]];
  let n = 0;
  for (const g of groups) {
    if (collapsed.has(g.key)) {
      pages[pages.length - 1].push({ group: g, rows: [], continued: false });
      continue;
    }
    let i = 0;
    while (i < g.rows.length) {
      if (n === size) {
        pages.push([]);
        n = 0;
      }
      const take = Math.min(size - n, g.rows.length - i);
      pages[pages.length - 1].push({ group: g, rows: g.rows.slice(i, i + take), continued: i > 0 });
      i += take;
      n += take;
    }
  }
  return pages;
}

/** Projenin bulunduğu sayfa; listede değilse `null`. */
export function pageOf(pages: readonly PageGroup[][], id: string): number | null {
  const i = pages.findIndex((pg) => pg.some((x) => x.rows.some((r) => projId(r) === id)));
  return i < 0 ? null : i;
}

/** Sayfanın ilk ve son satırının sırası (1'den), sayfadaki satır yoksa [0, 0]. */
export function pageRange(pages: readonly PageGroup[][], index: number): [number, number] {
  const count = (pg: readonly PageGroup[]) => pg.reduce((a, x) => a + x.rows.length, 0);
  const before = pages.slice(0, index).reduce((a, pg) => a + count(pg), 0);
  const here = count(pages[index] ?? []);
  return here ? [before + 1, before + here] : [0, 0];
}

/** Sayfa düğmeleri: ilk, son, seçilinin iki yanı; aradaki boşluk `null`. */
export function pageButtons(current: number, total: number): (number | null)[] {
  const keep = new Set([0, total - 1, current - 1, current, current + 1].filter((i) => i >= 0 && i < total));
  const out: (number | null)[] = [];
  [...keep].sort((a, b) => a - b).forEach((i, k, arr) => {
    if (k > 0 && i - arr[k - 1] > 1) out.push(null);
    out.push(i);
  });
  return out;
}

/** ↑ ↓ sonrası seçilecek proje; seçim yoksa ya da listede değilse ilk satır. */
export function stepSelection(order: readonly string[], current: string | null, dir: 1 | -1): string | null {
  if (order.length === 0) return null;
  const i = current ? order.indexOf(current) : -1;
  if (i < 0) return order[0];
  return order[Math.max(0, Math.min(order.length - 1, i + dir))];
}
