import * as React from "react";
import { getDataverseClient } from "@/freight/lib/dataverse";
import { EXCLUDED_EXPENSE_NUMS as SHARED_EXCLUDED_EXPENSE_NUMS } from "@/freight/lib/dataverse/actualExpenseRollup";
import { EXPENSE_LINE_COLUMNS } from "@/freight/lib/dataverse/columnOrder";
import { EXCLUDED_ID_EXEMPT_NUMS, returnedSign } from "@/freight/lib/dataverse/expenseExemptions";
import { KEY_PREFIX, CACHE_UPDATED_EVENT, type CacheUpdatedDetail } from "@/freight/lib/storage/entityCache";
import { fetchExtraCostExpenseRows } from "@/freight/lib/dataverse/extraCostExpense";
import { projectRealizedRows } from "@/freight/lib/dataverse/v2/realizedLines";

const INVENTDIMB_ENTITY = "mserp_inventdimbientities";

const DIST_ENTITY = "mserp_tryaifrtexpenselinedistlineentities";

const EXPENSE_ENTITY = "mserp_tryaiexpenselineentities";

const EXPENSE_TABLE_ENTITY = "mserp_tryaiexpensetableentities";

const ACCOUNT_TYPE_CUSTOMER = 200000001;
const COST_ACCOUNT_TYPES = new Set<number>([
  200000003,
  200000000,
  200000002,
]);

import { NON_VOYAGE_CODES } from "@/lib/fixtures/world";
const EXCLUDED_EXPENSE_IDS = new Set<string>(NON_VOYAGE_CODES);

const EXCLUDED_EXPENSE_NUMS = SHARED_EXCLUDED_EXPENSE_NUMS;

function isFixingProject(projectNo: string): boolean {
  return projectNo.startsWith("FIX-");
}

const EXPENSE_REFMAP_ENTITY = "mserp_tryaiotherexpenseprojectlineentities";

const IN_CHUNK_SIZE = 50;

function parsePosted(raw: unknown, formatted?: unknown): boolean | null {
  const f = String(formatted ?? "")
    .trim()
    .toLowerCase();
  if (f === "yes" || f === "evet") return true;
  if (f === "no" || f === "hayır" || f === "hayir") return false;
  if (raw === true || raw === 1 || raw === "1" || raw === 200000001)
    return true;
  if (raw === false || raw === 0 || raw === "0" || raw === 200000000)
    return false;
  const s = String(raw ?? "")
    .trim()
    .toLowerCase();
  if (s === "yes" || s === "evet" || s === "true" || s === "200000001")
    return true;
  if (
    s === "no" ||
    s === "hayır" ||
    s === "hayir" ||
    s === "false" ||
    s === "200000000"
  )
    return false;
  return null;
}

function isReturnedYes(raw: unknown, formatted?: unknown): boolean {
  const f = String(formatted ?? "")
    .trim()
    .toLowerCase();
  if (f === "yes" || f === "evet") return true;
  if (f === "no" || f === "hayır" || f === "hayir") return false;
  return raw === true || raw === 1 || raw === "1" || raw === 200000001;
}

const PROJECTS_MASTER_ENTITY = "mserp_etgtryprojecttableentities";
const MAX_CACHE_ENTRIES = 60;

interface CachedExpenseResult {
  rows: Record<string, unknown>[];
  fetchedAt: string;
}

const expenseLineCache = new Map<string, CachedExpenseResult>();

function cacheGet(projectNo: string): CachedExpenseResult | undefined {
  const hit = expenseLineCache.get(projectNo);
  if (hit) {
    expenseLineCache.delete(projectNo);
    expenseLineCache.set(projectNo, hit);
  }
  return hit;
}

function cacheSet(projectNo: string, entry: CachedExpenseResult): void {
  expenseLineCache.delete(projectNo);
  expenseLineCache.set(projectNo, entry);
  while (expenseLineCache.size > MAX_CACHE_ENTRIES) {
    const oldest = expenseLineCache.keys().next().value;
    if (oldest === undefined) break;
    expenseLineCache.delete(oldest);
  }
}

if (typeof window !== "undefined") {
  window.addEventListener(CACHE_UPDATED_EVENT, (e) => {
    const detail = (e as CustomEvent<CacheUpdatedDetail>).detail;
    if (detail?.entitySet === PROJECTS_MASTER_ENTITY) expenseLineCache.clear();
  });
  window.addEventListener("storage", (e) => {
    if (e.key === `${KEY_PREFIX}${PROJECTS_MASTER_ENTITY}`) expenseLineCache.clear();
  });
}


async function runExpenseChain(
  projectNo: string
): Promise<Record<string, unknown>[]> {
  const client = getDataverseClient();

  const [dimSettled, refMapSettled, projNumSettled, extraCostSettled] =
    await Promise.allSettled([
      client.listAll<Record<string, unknown>>(INVENTDIMB_ENTITY, {
        $filter: `mserp_inventdimension2 eq '${projectNo}'`,
        $select: "mserp_inventdimid",
      }),
      client.listAll<Record<string, unknown>>(EXPENSE_REFMAP_ENTITY, {
        $filter: `mserp_etgtryprojid eq '${projectNo}'`,
        $select: "mserp_tryexpensetype,mserp_refexpenseid",
      }),
      client.listAll<Record<string, unknown>>(EXPENSE_ENTITY, {
        $filter: `mserp_projectnum eq '${projectNo}'`,
        $select: "mserp_expensenum",
      }),
      fetchExtraCostExpenseRows(client, projectNo),
    ]);

  const extraCostRows =
    extraCostSettled.status === "fulfilled" ? extraCostSettled.value : [];
  if (extraCostSettled.status === "rejected") {
    console.warn(
      `[useProjectExpenseLines] extra-cost fetch failed for ${projectNo}:`,
      extraCostSettled.reason
    );
  }

  if (dimSettled.status === "rejected") throw dimSettled.reason;
  const dimResult = dimSettled.value;

  const projNumExpensenums: string[] = [];
  if (projNumSettled.status === "fulfilled") {
    for (const r of projNumSettled.value.value) {
      const n = String(r.mserp_expensenum ?? "").trim();
      if (n) projNumExpensenums.push(n);
    }
  } else {
    console.warn(
      `[useProjectExpenseLines] projectnum-direct fetch failed for ${projectNo} — using inventdimid chain only:`,
      projNumSettled.reason
    );
  }

  const refMap = new Map<string, string>();
  if (refMapSettled.status === "fulfilled") {
    for (const r of refMapSettled.value.value) {
      const k = String(r.mserp_tryexpensetype ?? "").trim();
      const v = String(r.mserp_refexpenseid ?? "").trim();
      if (k && v && !refMap.has(k)) refMap.set(k, v);
    }
  } else {
    console.warn(
      `[useProjectExpenseLines] refmap fetch failed for ${projectNo} — proceeding without expense-class labels:`,
      refMapSettled.reason
    );
  }

  const inventDimIds = [
    ...new Set(
      dimResult.value
        .map((r) => String(r.mserp_inventdimid ?? "").trim())
        .filter((s): s is string => s.length > 0)
    ),
  ];

  const distExpensenums: string[] = [];
  const distPairSet = new Set<string>();
  for (let i = 0; i < inventDimIds.length; i += IN_CHUNK_SIZE) {
    const chunk = inventDimIds.slice(i, i + IN_CHUNK_SIZE);
    const inFilter = `Microsoft.Dynamics.CRM.In(PropertyName='mserp_inventdimid',PropertyValues=[${chunk
      .map((id) => `'${id}'`)
      .join(",")}])`;
    const distResult = await client.listAll<Record<string, unknown>>(
      DIST_ENTITY,
      { $filter: inFilter, $select: "mserp_expensenum,mserp_expenseid" }
    );
    for (const r of distResult.value) {
      const n = String(r.mserp_expensenum ?? "").trim();
      if (!n) continue;
      distExpensenums.push(n);
      const code = String(r.mserp_expenseid ?? "").trim();
      if (code) distPairSet.add(`${n}|${code}`);
    }
  }

  const expensenums = [...new Set([...distExpensenums, ...projNumExpensenums])];

  if (expensenums.length === 0) {
    cacheSet(projectNo, {
      rows: extraCostRows,
      fetchedAt: new Date().toISOString(),
    });
    return extraCostRows;
  }

  const linePromises: Promise<{ value: Record<string, unknown>[] }>[] = [];
  const headerPromises: Promise<{ value: Record<string, unknown>[] }>[] = [];
  for (let i = 0; i < expensenums.length; i += IN_CHUNK_SIZE) {
    const chunk = expensenums.slice(i, i + IN_CHUNK_SIZE);
    const inFilter = `Microsoft.Dynamics.CRM.In(PropertyName='mserp_expensenum',PropertyValues=[${chunk
      .map((n) => `'${n}'`)
      .join(",")}])`;
    linePromises.push(
      client.listAll<Record<string, unknown>>(EXPENSE_ENTITY, {
        $filter: inFilter,
        $select: EXPENSE_LINE_COLUMNS.join(","),
        $count: true,
      })
    );
    headerPromises.push(
      client.listAll<Record<string, unknown>>(EXPENSE_TABLE_ENTITY, {
        $filter: inFilter,
        $select:
          "mserp_expensenum,mserp_currencycode,mserp_exchratesecond,mserp_accounttype,mserp_posted,mserp_isreturned,mserp_transdate",
      })
    );
  }
  const [lineSettled, headerSettled] = await Promise.all([
    Promise.all(linePromises),
    Promise.allSettled(headerPromises),
  ]);

  const all: Record<string, unknown>[] = [];
  for (const r of lineSettled) all.push(...r.value);

  const headerByExpensenum = new Map<
    string,
    {
      currency: string;
      rate: number;
      accountType: number | null;
      posted: boolean | null;
      isReturned: boolean;
      transDate: string | null;
    }
  >();
  for (const settled of headerSettled) {
    if (settled.status !== "fulfilled") continue;
    for (const h of settled.value.value) {
      const num = String(h.mserp_expensenum ?? "").trim();
      const cur = String(h.mserp_currencycode ?? "").trim().toUpperCase();
      const rate = Number(h.mserp_exchratesecond);
      const at = Number(h.mserp_accounttype);
      if (!num) continue;
      headerByExpensenum.set(num, {
        currency: cur || "USD",
        rate: Number.isFinite(rate) ? rate : 1,
        accountType: Number.isFinite(at) ? at : null,
        posted: parsePosted(
          h.mserp_posted,
          h["mserp_posted@OData.Community.Display.V1.FormattedValue"]
        ),
        isReturned: isReturnedYes(
          h.mserp_isreturned,
          h["mserp_isreturned@OData.Community.Display.V1.FormattedValue"]
        ),
        transDate:
          typeof h.mserp_transdate === "string" && h.mserp_transdate
            ? h.mserp_transdate
            : null,
      });
    }
  }
  const headerFailureCount = headerSettled.filter(
    (s) => s.status === "rejected"
  ).length;
  if (headerFailureCount > 0) {
    console.warn(
      `[useProjectExpenseLines] expense-table header fetch failed for ${headerFailureCount}/${headerSettled.length} chunks of ${projectNo} — lines in those chunks will be dropped (no way to confirm accounttype / FX rate).`
    );
  }

  const enriched: Record<string, unknown>[] = [];
  let droppedExcludedCount = 0;
  let droppedNoHeaderCount = 0;
  let droppedUnknownAccountTypeCount = 0;
  let droppedForeignProjectCount = 0;
  let droppedDraftCount = 0;
  let droppedDimMismatchCount = 0;
  for (const r of all) {
    const code = String(r.mserp_expenseid ?? "").trim();
    const expensenum = String(r.mserp_expensenum ?? "").trim();
    if (code && EXCLUDED_EXPENSE_IDS.has(code) && !EXCLUDED_ID_EXEMPT_NUMS.has(expensenum)) {
      droppedExcludedCount += 1;
      continue;
    }
    const linePid = String(r.mserp_projectnum ?? "").trim();
    if (EXCLUDED_EXPENSE_NUMS.has(expensenum)) {
      droppedExcludedCount += 1;
      continue;
    }
    if (linePid && linePid !== projectNo && !isFixingProject(linePid)) {
      droppedForeignProjectCount += 1;
      continue;
    }
    const pairDistributed =
      !!expensenum && !!code && distPairSet.has(`${expensenum}|${code}`);
    if (!pairDistributed) {
      const ddv = String(r.mserp_defaultdimensiondisplayvalue ?? "");
      if (!ddv.includes(projectNo)) {
        droppedDimMismatchCount += 1;
        continue;
      }
    }
    const header = expensenum ? headerByExpensenum.get(expensenum) : undefined;
    if (!header) {
      droppedNoHeaderCount += 1;
      continue;
    }
    if (header.posted === false) {
      droppedDraftCount += 1;
      continue;
    }
    const base =
      header.accountType === ACCOUNT_TYPE_CUSTOMER
        ? -1
        : header.accountType !== null &&
            COST_ACCOUNT_TYPES.has(header.accountType)
          ? +1
          : 0;
    if (base === 0) {
      droppedUnknownAccountTypeCount += 1;
      continue;
    }
    const sign = returnedSign(base, header.isReturned, projectNo);

    const out: Record<string, unknown> = { ...r };
    const ref = code ? refMap.get(code) : undefined;
    if (ref) out.mserp_refexpenseid = ref;
    out.mserp_transdate = header.transDate;

    const amount = Number(r.mserp_amountcur);
    if (Number.isFinite(amount)) {
      const usd = header.currency === "USD" ? amount : amount * header.rate;
      out.mserp_amountcur_usd = sign * usd;
      out.mserp_currencycode = header.currency;
      out.mserp_exchratesecond = header.rate;
      out.mserp_accounttype = header.accountType;
    }
    enriched.push(out);
  }
  const droppedTotal =
    droppedExcludedCount +
    droppedNoHeaderCount +
    droppedUnknownAccountTypeCount +
    droppedForeignProjectCount +
    droppedDraftCount +
    droppedDimMismatchCount;
  if (droppedTotal > 0) {
    console.info(
      `[useProjectExpenseLines] ${projectNo}: kept ${enriched.length}/${all.length} lines (dropped ${droppedExcludedCount} excluded-id, ${droppedNoHeaderCount} no-header, ${droppedUnknownAccountTypeCount} unknown-accounttype, ${droppedForeignProjectCount} foreign-projectnum, ${droppedDraftCount} draft, ${droppedDimMismatchCount} dim-mismatch).`
    );
  }

  const combined = [...enriched, ...extraCostRows];
  cacheSet(projectNo, { rows: combined, fetchedAt: new Date().toISOString() });
  return combined;
}

const inFlight = new Map<string, Promise<Record<string, unknown>[]>>();

function fetchExpenseLines(
  projectNo: string
): Promise<Record<string, unknown>[]> {
  const cached = cacheGet(projectNo);
  if (cached) return Promise.resolve(cached.rows);
  const running = inFlight.get(projectNo);
  if (running) return running;
  const p = projectRealizedRows(projectNo, runExpenseChain, cacheSet);
  inFlight.set(projectNo, p);
  p.then(
    () => inFlight.delete(projectNo),
    () => inFlight.delete(projectNo)
  );
  return p;
}

export function prefetchProjectExpenseLines(
  projectNo: string | null | undefined
): void {
  if (!projectNo) return;
  if (cacheGet(projectNo) || inFlight.has(projectNo)) return;
  void fetchExpenseLines(projectNo).catch(() => {
  });
}

export interface UseProjectExpenseLinesReturn {
  rows: Record<string, unknown>[];
  isFetching: boolean;
  fetchedAt: string | null;
  error: string | null;
}

export function useProjectExpenseLines(
  projectNo: string | null | undefined
): UseProjectExpenseLinesReturn {
  const [rows, setRows] = React.useState<Record<string, unknown>[]>([]);
  const [isFetching, setIsFetching] = React.useState(false);
  const [fetchedAt, setFetchedAt] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!projectNo) {
      setRows([]);
      setError(null);
      return;
    }
    const cached = cacheGet(projectNo);
    if (cached) {
      setRows(cached.rows);
      setFetchedAt(cached.fetchedAt);
      setError(null);
      setIsFetching(false);
      return;
    }
    let cancelled = false;
    setIsFetching(true);
    setError(null);
    fetchExpenseLines(projectNo)
      .then((resultRows) => {
        if (cancelled) return;
        setRows(resultRows);
        setFetchedAt(
          cacheGet(projectNo)?.fetchedAt ?? new Date().toISOString()
        );
        setError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        const message = err instanceof Error ? err.message : String(err);
        console.warn(
          `[useProjectExpenseLines] fetch failed for ${projectNo}:`,
          err
        );
        setError(message);
      })
      .finally(() => {
        if (!cancelled) setIsFetching(false);
      });
    return () => {
      cancelled = true;
    };
  }, [projectNo]);

  return {
    rows,
    isFetching,
    fetchedAt,
    error,
  };
}
