import type { DataverseClient } from "./client";
import { runWithConcurrency, MAX_CONCURRENT_CHUNKS } from "./refreshAll";
import { EXCLUDED_EXPENSE_NUMS } from "./actualExpenseRollup";


const ACCOUNT_TYPE_CUSTOMER = 200000001;

import { DEMURRAGE_CODES as DEMURRAGE_EXPENSE_IDS } from "@/lib/fixtures/world";
export { DEMURRAGE_EXPENSE_IDS };

import { SHARED_EXPENSE_CODES as DEMURRAGE_SHARED_EXPENSE_IDS } from "@/lib/fixtures/world";
export { DEMURRAGE_SHARED_EXPENSE_IDS };

import { DEMURRAGE_EXCLUDED_CODES as DEMURRAGE_EXCLUDED_EXPENSE_IDS } from "@/lib/fixtures/world";
export { DEMURRAGE_EXCLUDED_EXPENSE_IDS };

const REFLECTION_TEXT = /REFLECTION|YANSITMA/;

export const REFLECTION_TEXT_PATTERN = REFLECTION_TEXT;

const DEMURRAGE_TEXT = /DEMUR|DEMOR/;

export const DEMURRAGE_TEXT_PATTERN = DEMURRAGE_TEXT;

export const DEMURRAGE_TEXT_ROOTS = ["DEMUR", "DEMOR"] as const;

export interface DemurrageProjectRow {
  projectNo: string;
  totalUsd: number;
  lineCount: number;
  latestDate: string | null;
  invoices: { usd: number; date: string | null }[];
}

const EXPENSE_ENTITY = "mserp_tryaiexpenselineentities";
const EXPENSE_TABLE_ENTITY = "mserp_tryaiexpensetableentities";
const DIST_ENTITY = "mserp_tryaifrtexpenselinedistlineentities";
const INVENTDIMB_ENTITY = "mserp_inventdimbientities";

const FILTER_BUDGET = 2500;

const OR_CHUNK = 40;

function str(r: Record<string, unknown>, k: string): string {
  const v = r[k];
  return typeof v === "string" ? v.trim() : v == null ? "" : String(v).trim();
}

function quote(v: string): string {
  return v.replace(/'/g, "''");
}

function orFilter(field: string, values: string[]): string {
  return values.map((v) => `${field} eq '${quote(v)}'`).join(" or ");
}

function inFilter(field: string, values: string[]): string {
  return `Microsoft.Dynamics.CRM.In(PropertyName='${field}',PropertyValues=[${values
    .map((v) => `'${quote(v)}'`)
    .join(",")}])`;
}

function dedicatedCodeFilter(): string {
  return orFilter("mserp_expenseid", [...DEMURRAGE_EXPENSE_IDS]);
}

function lineCodeFilter(): string {
  const shared = orFilter("mserp_expenseid", [
    ...DEMURRAGE_SHARED_EXPENSE_IDS,
  ]);
  const text = DEMURRAGE_TEXT_ROOTS.map(
    (t) => `contains(mserp_description,'${t}')`
  ).join(" or ");
  return `(${dedicatedCodeFilter()}) or ((${shared}) and (${text}))`;
}

function isDemurrageLine(r: Record<string, unknown>): boolean {
  const code = str(r, "mserp_expenseid");
  if (DEMURRAGE_EXCLUDED_EXPENSE_IDS.includes(code)) return false;
  if (EXCLUDED_EXPENSE_NUMS.has(str(r, "mserp_expensenum"))) return false;
  if (
    !DEMURRAGE_EXPENSE_IDS.includes(code) &&
    !DEMURRAGE_SHARED_EXPENSE_IDS.includes(code)
  ) {
    return false;
  }
  const text = str(r, "mserp_description").toUpperCase();
  if (REFLECTION_TEXT.test(text)) return false;
  return DEMURRAGE_TEXT.test(text);
}

function chunkByBudget(keys: string[]): string[][] {
  const out: string[][] = [];
  let cur: string[] = [];
  let len = 0;
  for (const k of keys) {
    const cost = k.length + 4;
    if (cur.length > 0 && len + cost > FILTER_BUDGET) {
      out.push(cur);
      cur = [];
      len = 0;
    }
    cur.push(k);
    len += cost;
  }
  if (cur.length > 0) out.push(cur);
  return out;
}

let inFilterSupported = true;

function isFilterUnsupported(err: unknown): boolean {
  const status = (err as { status?: number } | null)?.status;
  return status === 400 || status === 405 || status === 501;
}

function keyChunkTask<T>(
  client: DataverseClient,
  entitySet: string,
  field: string,
  keys: string[],
  select: string,
  extraFilter: string | null,
  sink: (rows: T[]) => void
): () => Promise<void> {
  const withExtra = (clause: string) =>
    extraFilter ? `${clause} and (${extraFilter})` : clause;

  const viaOr = async () => {
    for (let i = 0; i < keys.length; i += OR_CHUNK) {
      const res = await client.listAll<T>(entitySet, {
        $select: select,
        $filter: withExtra(`(${orFilter(field, keys.slice(i, i + OR_CHUNK))})`),
      });
      sink(res.value);
    }
  };

  return async () => {
    if (!inFilterSupported) return viaOr();
    try {
      const res = await client.listAll<T>(entitySet, {
        $select: select,
        $filter: withExtra(inFilter(field, keys)),
      });
      sink(res.value);
    } catch (err) {
      if (!isFilterUnsupported(err)) throw err;
      console.warn(
        "[demurrage] In() reddedildi, or zincirine düşülüyor:",
        err
      );
      inFilterSupported = false;
      await viaOr();
    }
  };
}

interface ChunkRunner {
  run: (tasks: Array<() => Promise<void>>) => Promise<void>;
  byKey: <T>(
    entity: string,
    field: string,
    keys: string[],
    select: string,
    extra: string | null,
    sink: (rows: T[]) => void
  ) => Array<() => Promise<void>>;
  count: (n: number) => void;
  requests: () => number;
}

function makeChunkRunner(client: DataverseClient): ChunkRunner {
  let requests = 0;
  return {
    run: async (tasks) => {
      requests += tasks.length;
      await runWithConcurrency(tasks, MAX_CONCURRENT_CHUNKS);
    },
    byKey: <T,>(
      entity: string,
      field: string,
      keys: string[],
      select: string,
      extra: string | null,
      sink: (rows: T[]) => void
    ) =>
      chunkByBudget(keys).map((slice) =>
        keyChunkTask<T>(client, entity, field, slice, select, extra, sink)
      ),
    count: (n) => {
      requests += n;
    },
    requests: () => requests,
  };
}

async function resolveProjectOf(
  lines: Record<string, unknown>[],
  runner: ChunkRunner
): Promise<(r: Record<string, unknown>) => string> {
  const { run, byKey } = runner;
  const needProject = [
    ...new Set(
      lines
        .filter((r) => !str(r, "mserp_projectnum"))
        .map((r) => str(r, "mserp_expensenum"))
        .filter(Boolean)
    ),
  ];
  const dist: Record<string, unknown>[] = [];
  if (needProject.length > 0) {
    await run(
      byKey<Record<string, unknown>>(
        DIST_ENTITY,
        "mserp_expensenum",
        needProject,
        DIST_SELECT,
        null,
        (rs) => dist.push(...rs)
      )
    );
  }

  const projByExpenseNum = new Map<string, string>();
  const pendingDims = new Map<string, string>();
  for (const d of dist) {
    const num = str(d, "mserp_expensenum");
    if (!num || projByExpenseNum.has(num)) continue;
    const proj = str(d, "mserp_etgtryprojid");
    if (proj) {
      projByExpenseNum.set(num, proj);
      pendingDims.delete(num);
      continue;
    }
    const dim = str(d, "mserp_inventdimid");
    if (dim && !pendingDims.has(num)) pendingDims.set(num, dim);
  }

  if (pendingDims.size > 0) {
    const projByDim = new Map<string, string>();
    await run(
      byKey<Record<string, unknown>>(
        INVENTDIMB_ENTITY,
        "mserp_inventdimid",
        [...new Set(pendingDims.values())],
        "mserp_inventdimid,mserp_inventdimension2",
        null,
        (rs) => {
          for (const x of rs) {
            const dim = str(x, "mserp_inventdimid");
            const proj = str(x, "mserp_inventdimension2");
            if (dim && proj) projByDim.set(dim, proj);
          }
        }
      )
    );
    for (const [num, dim] of pendingDims) {
      const proj = projByDim.get(dim);
      if (proj) projByExpenseNum.set(num, proj);
    }
  }

  return (r) =>
    str(r, "mserp_projectnum") ||
    projByExpenseNum.get(str(r, "mserp_expensenum")) ||
    "";
}

export interface DemurrageWindow {
  from: string;
  to: string;
}

const LINE_SELECT = [
  "mserp_expensenum",
  "mserp_expenseid",
  "mserp_description",
  "mserp_amountcur",
  "mserp_projectnum",
].join(",");
const DIST_SELECT = "mserp_expensenum,mserp_etgtryprojid,mserp_inventdimid";
const HEADER_SELECT = [
  "mserp_expensenum",
  "mserp_accounttype",
  "mserp_currencycode",
  "mserp_exchratesecond",
  "mserp_transdate",
  "mserp_isreturned",
].join(",");

function isReturnedYes(h: Record<string, unknown>): boolean {
  const f = String(
    h["mserp_isreturned@OData.Community.Display.V1.FormattedValue"] ?? ""
  )
    .trim()
    .toLowerCase();
  if (f === "yes" || f === "evet") return true;
  if (f === "no" || f === "hayır" || f === "hayir") return false;
  const raw = h.mserp_isreturned;
  return raw === true || raw === 1 || raw === "1" || raw === 200000001;
}

function dateFilter(w: DemurrageWindow): string {
  const next = new Date(`${w.to}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  const exclusiveEnd = next.toISOString().slice(0, 10);
  return `mserp_transdate ge ${w.from} and mserp_transdate lt ${exclusiveEnd}`;
}

export async function fetchVesselDemurrage(
  client: DataverseClient,
  window?: DemurrageWindow | null
): Promise<DemurrageProjectRow[]> {
  const t0 = Date.now();
  const runner = makeChunkRunner(client);
  const { run, byKey } = runner;

  runner.count(1);
  let lineRes: { value: Record<string, unknown>[] };
  try {
    lineRes = await client.listAll<Record<string, unknown>>(EXPENSE_ENTITY, {
      $filter: lineCodeFilter(),
      $select: LINE_SELECT,
    });
  } catch (err) {
    if (!isFilterUnsupported(err)) throw err;
    console.warn(
      "[demurrage] contains() reddedildi, paylaşık hesaplar istemcide eleniyor:",
      err
    );
    runner.count(1);
    lineRes = await client.listAll<Record<string, unknown>>(EXPENSE_ENTITY, {
      $filter: orFilter("mserp_expenseid", [
        ...DEMURRAGE_EXPENSE_IDS,
        ...DEMURRAGE_SHARED_EXPENSE_IDS,
      ]),
      $select: LINE_SELECT,
    });
  }
  const fetched = lineRes.value;
  const candidates = fetched.filter(isDemurrageLine);
  if (candidates.length === 0) return [];

  const headers = new Map<string, Record<string, unknown>>();
  const candidateNums = [
    ...new Set(
      candidates.map((r) => str(r, "mserp_expensenum")).filter(Boolean)
    ),
  ];
  await run(
    byKey<Record<string, unknown>>(
      EXPENSE_TABLE_ENTITY,
      "mserp_expensenum",
      candidateNums,
      HEADER_SELECT,
      window ? dateFilter(window) : null,
      (rs) => {
        for (const h of rs) headers.set(str(h, "mserp_expensenum"), h);
      }
    )
  );

  const lines = candidates.filter((r) =>
    headers.has(str(r, "mserp_expensenum"))
  );
  if (lines.length === 0) {
    console.info(
      "[demurrage] %d/%d satır · dönemde 0 · %d istek · %.1fs",
      candidates.length,
      fetched.length,
      runner.requests(),
      (Date.now() - t0) / 1000
    );
    return [];
  }

  const projectOf = await resolveProjectOf(lines, runner);

  const unlinked = lines.filter((r) => projectOf(r) === "").length;
  const shared = lines.filter((r) =>
    DEMURRAGE_SHARED_EXPENSE_IDS.includes(str(r, "mserp_expenseid"))
  ).length;
  console.info(
    "[demurrage] %d/%d satır (%d paylaşık) → dönemde %d (%d projesiz) · %d istek · %.1fs · %s",
    candidates.length,
    fetched.length,
    shared,
    lines.length,
    unlinked,
    runner.requests(),
    (Date.now() - t0) / 1000,
    window ? `${window.from}..${window.to}` : "tüm zamanlar"
  );

  return aggregate(lines, headers, projectOf);
}


function aggregate(
  lines: Record<string, unknown>[],
  headers: Map<string, Record<string, unknown>>,
  projectOf: (r: Record<string, unknown>) => string
): DemurrageProjectRow[] {
  type Acc = DemurrageProjectRow & { byVoucher: Map<string, { usd: number; date: string | null }> };
  const agg = new Map<string, Acc>();
  for (const r of lines) {
    const voucher = str(r, "mserp_expensenum");
    const header = headers.get(voucher);
    if (!header) continue;

    const accountType = Number(header.mserp_accounttype);
    if (Number.isFinite(accountType) && accountType === ACCOUNT_TYPE_CUSTOMER) continue;

    const amount = toUsd(Number(r.mserp_amountcur), header);
    if (amount == null) continue;
    const usd = isReturnedYes(header) ? -amount : amount;

    const projectNo = projectOf(r);
    const date = str(header, "mserp_transdate") || null;
    let p = agg.get(projectNo);
    if (!p) {
      p = { projectNo, totalUsd: 0, lineCount: 0, latestDate: null, invoices: [], byVoucher: new Map() };
      agg.set(projectNo, p);
    }
    p.totalUsd += usd;
    p.lineCount += 1;
    if (date && (!p.latestDate || date > p.latestDate)) p.latestDate = date;
    const inv = p.byVoucher.get(voucher);
    if (inv) inv.usd += usd;
    else p.byVoucher.set(voucher, { usd, date });
  }
  return [...agg.values()]
    .map(({ byVoucher, ...row }) => ({ ...row, invoices: [...byVoucher.values()] }))
    .sort((a, b) => b.totalUsd - a.totalUsd);
}

function toUsd(
  amount: number,
  header: Record<string, unknown>
): number | null {
  if (!Number.isFinite(amount)) return null;
  const currency = str(header, "mserp_currencycode").toUpperCase();
  if (currency === "USD") return amount;
  const rate = Number(header.mserp_exchratesecond);
  if (!Number.isFinite(rate) || rate === 0) return null;
  return amount * rate;
}


import { DETENTION_CODES as DETENTION_EXPENSE_IDS } from "@/lib/fixtures/world";
export { DETENTION_EXPENSE_IDS };

const DETENTION_TEXT = /DETEN|DETAN|KOYMA/;
const DETENTION_TEXT_ROOTS = ["DETEN", "DETAN", "KOYMA"] as const;

function isDetentionLine(r: Record<string, unknown>): boolean {
  if (!DETENTION_EXPENSE_IDS.includes(str(r, "mserp_expenseid"))) return false;
  const text = str(r, "mserp_description").toUpperCase();
  if (REFLECTION_TEXT.test(text)) return false;
  if (isDemurrageLine(r)) return false;
  return DETENTION_TEXT.test(text);
}

export interface DetentionInvoiceRow {
  projectNo: string;
  expenseNum: string;
  documentNum: string;
  usd: number;
  date: string | null;
}

export async function fetchVesselDetentionInvoices(
  client: DataverseClient
): Promise<DetentionInvoiceRow[]> {
  const t0 = Date.now();
  const runner = makeChunkRunner(client);
  const codes = orFilter("mserp_expenseid", [...DETENTION_EXPENSE_IDS]);
  const text = DETENTION_TEXT_ROOTS.map(
    (t) => `contains(mserp_description,'${t}')`
  ).join(" or ");

  runner.count(1);
  let lineRes: { value: Record<string, unknown>[] };
  try {
    lineRes = await client.listAll<Record<string, unknown>>(EXPENSE_ENTITY, {
      $filter: `(${codes}) and (${text})`,
      $select: LINE_SELECT,
    });
  } catch (err) {
    if (!isFilterUnsupported(err)) throw err;
    console.warn("[detention] contains() reddedildi, metin istemcide:", err);
    runner.count(1);
    lineRes = await client.listAll<Record<string, unknown>>(EXPENSE_ENTITY, {
      $filter: codes,
      $select: LINE_SELECT,
    });
  }
  const lines = lineRes.value.filter(isDetentionLine);
  if (lines.length === 0) return [];

  const headers = new Map<string, Record<string, unknown>>();
  await runner.run(
    runner.byKey<Record<string, unknown>>(
      EXPENSE_TABLE_ENTITY,
      "mserp_expensenum",
      [...new Set(lines.map((r) => str(r, "mserp_expensenum")).filter(Boolean))],
      `${HEADER_SELECT},mserp_documentnum`,
      null,
      (rs) => {
        for (const h of rs) headers.set(str(h, "mserp_expensenum"), h);
      }
    )
  );
  const projectOf = await resolveProjectOf(lines, runner);

  const byInvoice = new Map<string, DetentionInvoiceRow>();
  let unlinked = 0;
  for (const r of lines) {
    const num = str(r, "mserp_expensenum");
    const header = headers.get(num);
    if (!header) continue;
    if (Number(header.mserp_accounttype) === ACCOUNT_TYPE_CUSTOMER) continue;
    const amount = toUsd(Number(r.mserp_amountcur), header);
    if (amount == null) continue;
    const projectNo = projectOf(r);
    if (!projectNo) {
      unlinked += 1;
      continue;
    }
    const key = `${num}|${projectNo}`;
    const prev = byInvoice.get(key);
    const usd = isReturnedYes(header) ? -amount : amount;
    byInvoice.set(key, {
      projectNo,
      expenseNum: num,
      documentNum: str(header, "mserp_documentnum"),
      usd: (prev?.usd ?? 0) + usd,
      date: str(header, "mserp_transdate") || null,
    });
  }
  console.info(
    "[detention] %d satır → %d fatura (%d projesiz) · %d istek · %.1fs",
    lines.length,
    byInvoice.size,
    unlinked,
    runner.requests(),
    (Date.now() - t0) / 1000
  );
  return [...byInvoice.values()];
}
