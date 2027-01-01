
import type { DataverseClient } from "@/freight/lib/dataverse";
import { listAllByInChunked } from "@/freight/lib/dataverse/refreshAll";
import { EXPENSE_LINE_COLUMNS } from "@/freight/lib/dataverse/columnOrder";
import { EXTRACOST_ENTITY } from "@/freight/lib/dataverse/extraCostExpense";
import { EXCLUDED_ID_EXEMPT_NUMS, returnedSign } from "@/freight/lib/dataverse/expenseExemptions";

export interface ActualExpenseRollupRow {
  projectNo: string;
  expenseId: string;
  expenseNum: string;
  refExpenseId: string | null;
  description: string;
  totalUsd: number;
  rowCount: number;
}

const INVENTDIMB_ENTITY = "mserp_inventdimbientities";
const DIST_ENTITY = "mserp_dmoaifrtexpenselinedistlineentities";
const EXPENSE_ENTITY = "mserp_dmoaiexpenselineentities";
const EXPENSE_TABLE_ENTITY = "mserp_dmoaiexpensetableentities";

export const ACCOUNT_TYPE_CUSTOMER = 200000001;
export const COST_ACCOUNT_TYPES = new Set<number>([200000003, 200000000, 200000002]);
const REFMAP_ENTITY = "mserp_dmoaiotherexpenseprojectlineentities";

import { NON_VOYAGE_CODES } from "@/lib/fixtures/world";
export const EXCLUDED_EXPENSE_IDS = new Set<string>(NON_VOYAGE_CODES);

export const EXCLUDED_EXPENSE_NUMS = new Set<string>([]);

function isFixingProject(projectNo: string): boolean {
  return projectNo.startsWith("FIX-");
}

export function parsePosted(raw: unknown, formatted?: unknown): boolean | null {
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

export function isReturnedYes(raw: unknown, formatted?: unknown): boolean {
  const f = String(formatted ?? "")
    .trim()
    .toLowerCase();
  if (f === "yes" || f === "evet") return true;
  if (f === "no" || f === "hayır" || f === "hayir") return false;
  return raw === true || raw === 1 || raw === "1" || raw === 200000001;
}


export type RollupStage =
  | "inventdimb"
  | "refmap"
  | "dist"
  | "expense-line"
  | "aggregate";

export const ROLLUP_STAGES: RollupStage[] = [
  "inventdimb",
  "refmap",
  "dist",
  "expense-line",
  "aggregate",
];

export interface RollupProgress {
  stage: RollupStage;
  status: "running" | "done";
  count?: number;
}

export type ProgressCallback = (p: RollupProgress) => void;


const EXTRACOST_ROLLUP_APPLY =
  "filter(mserp_dmosubprojectid ne null and mserp_dmosubprojectid ne '')" +
  "/groupby((mserp_dmosubprojectid,mserp_expenseid,mserp_expensename)," +
  "aggregate(mserp_distribuitionamountreporting with sum as totalusd,$count as rowcount))";

export async function fetchExtraCostRollupForAllProjects(
  client: DataverseClient,
  projids: string[]
): Promise<ActualExpenseRollupRow[]> {
  if (projids.length === 0) return [];
  const wanted = new Set(projids.map((p) => p.trim()).filter(Boolean));

  const res = await client.listAll<Record<string, unknown>>(EXTRACOST_ENTITY, {
    $apply: EXTRACOST_ROLLUP_APPLY,
  });

  const out: ActualExpenseRollupRow[] = [];
  for (const g of res.value) {
    const projectNo = String(g.mserp_dmosubprojectid ?? "").trim();
    if (!projectNo || !wanted.has(projectNo)) continue;
    const totalUsd = Number(g.totalusd);
    if (!Number.isFinite(totalUsd)) continue;
    const name = String(g.mserp_expensename ?? "").trim();
    const rowCount = Number(g.rowcount);
    out.push({
      projectNo,
      expenseId: String(g.mserp_expenseid ?? "").trim(),
      expenseNum: "",
      refExpenseId: name || null,
      description: name,
      totalUsd,
      rowCount: Number.isFinite(rowCount) ? rowCount : 0,
    });
  }
  return out;
}

export async function fetchActualExpenseRollupForAllProjects(
  client: DataverseClient,
  projids: string[],
  onProgress?: ProgressCallback
): Promise<ActualExpenseRollupRow[]> {
  if (projids.length === 0) return [];

  const extraCostPromise = fetchExtraCostRollupForAllProjects(
    client,
    projids
  ).catch((reason) => {
    console.warn(
      "[actualExpenseRollup] extra-cost (yan masraf) rollup failed — proceeding with freight-chain rows only:",
      reason
    );
    return [] as ActualExpenseRollupRow[];
  });

  onProgress?.({ stage: "inventdimb", status: "running" });
  onProgress?.({ stage: "refmap", status: "running" });

  const [dimSettled, refMapSettled, projNumSettled] = await Promise.allSettled([
    listAllByInChunked<Record<string, unknown>>(
      client,
      INVENTDIMB_ENTITY,
      "mserp_inventdimension2",
      projids,
      { $select: "mserp_inventdimension2,mserp_inventdimid" }
    ),
    listAllByInChunked<Record<string, unknown>>(
      client,
      REFMAP_ENTITY,
      "mserp_extdmoprojid",
      projids,
      {
        $select: "mserp_extdmoprojid,mserp_dmoexpensetype,mserp_refexpenseid",
      }
    ),
    listAllByInChunked<Record<string, unknown>>(
      client,
      EXPENSE_ENTITY,
      "mserp_projectnum",
      projids,
      { $select: "mserp_projectnum,mserp_expensenum" }
    ),
  ]);

  if (dimSettled.status === "rejected") throw dimSettled.reason;
  const dimResult = dimSettled.value;

  const projToProjnumExpenseNums = new Map<string, Set<string>>();
  if (projNumSettled.status === "fulfilled") {
    for (const r of projNumSettled.value.value) {
      const pid = String(r.mserp_projectnum ?? "").trim();
      const en = String(r.mserp_expensenum ?? "").trim();
      if (!pid || !en) continue;
      if (!projToProjnumExpenseNums.has(pid))
        projToProjnumExpenseNums.set(pid, new Set());
      projToProjnumExpenseNums.get(pid)!.add(en);
    }
  } else {
    console.warn(
      "[actualExpenseRollup] projectnum-direct fetch failed — using inventdimid chain only:",
      projNumSettled.reason
    );
  }

  const projRefMap = new Map<string, Map<string, string>>();
  if (refMapSettled.status === "fulfilled") {
    for (const r of refMapSettled.value.value) {
      const pid = String(r.mserp_extdmoprojid ?? "").trim();
      const type = String(r.mserp_dmoexpensetype ?? "").trim();
      const ref = String(r.mserp_refexpenseid ?? "").trim();
      if (!pid || !type || !ref) continue;
      if (!projRefMap.has(pid)) projRefMap.set(pid, new Map());
      projRefMap.get(pid)!.set(type, ref);
    }
  } else {
    console.warn(
      "[actualExpenseRollup] refmap fetch failed — proceeding without expense-class labels:",
      refMapSettled.reason
    );
  }

  const projToInventDimIds = new Map<string, Set<string>>();
  for (const r of dimResult.value) {
    const pid = String(r.mserp_inventdimension2 ?? "").trim();
    const did = String(r.mserp_inventdimid ?? "").trim();
    if (!pid || !did) continue;
    if (!projToInventDimIds.has(pid)) projToInventDimIds.set(pid, new Set());
    projToInventDimIds.get(pid)!.add(did);
  }

  const allInventDimIds = Array.from(
    new Set(
      Array.from(projToInventDimIds.values()).flatMap((s) => Array.from(s))
    )
  );

  onProgress?.({
    stage: "inventdimb",
    status: "done",
    count: allInventDimIds.length,
  });
  onProgress?.({
    stage: "refmap",
    status: "done",
    count:
      refMapSettled.status === "fulfilled"
        ? refMapSettled.value.value.length
        : 0,
  });

  if (projToInventDimIds.size === 0 && projToProjnumExpenseNums.size === 0)
    return await extraCostPromise;

  onProgress?.({ stage: "dist", status: "running" });
  const distResult = await listAllByInChunked<Record<string, unknown>>(
    client,
    DIST_ENTITY,
    "mserp_inventdimid",
    allInventDimIds,
    { $select: "mserp_inventdimid,mserp_expensenum,mserp_expenseid" }
  );
  const dimToExpenseNums = new Map<string, Set<string>>();
  const dimToExpensePairs = new Map<string, Set<string>>();
  for (const r of distResult.value) {
    const did = String(r.mserp_inventdimid ?? "").trim();
    const en = String(r.mserp_expensenum ?? "").trim();
    if (!did || !en) continue;
    if (!dimToExpenseNums.has(did)) dimToExpenseNums.set(did, new Set());
    dimToExpenseNums.get(did)!.add(en);
    const code = String(r.mserp_expenseid ?? "").trim();
    if (code) {
      if (!dimToExpensePairs.has(did)) dimToExpensePairs.set(did, new Set());
      dimToExpensePairs.get(did)!.add(`${en}|${code}`);
    }
  }

  const allExpenseNums = Array.from(
    new Set([
      ...Array.from(dimToExpenseNums.values()).flatMap((s) => Array.from(s)),
      ...Array.from(projToProjnumExpenseNums.values()).flatMap((s) =>
        Array.from(s)
      ),
    ])
  );

  onProgress?.({
    stage: "dist",
    status: "done",
    count: allExpenseNums.length,
  });

  if (allExpenseNums.length === 0) return await extraCostPromise;

  onProgress?.({ stage: "expense-line", status: "running" });
  const [expResult, headerSettled] = await Promise.all([
    listAllByInChunked<Record<string, unknown>>(
      client,
      EXPENSE_ENTITY,
      "mserp_expensenum",
      allExpenseNums,
      { $select: EXPENSE_LINE_COLUMNS.join(",") }
    ),
    listAllByInChunked<Record<string, unknown>>(
      client,
      EXPENSE_TABLE_ENTITY,
      "mserp_expensenum",
      allExpenseNums,
      {
        $select:
          "mserp_expensenum,mserp_currencycode,mserp_exchratesecond,mserp_accounttype,mserp_posted,mserp_isreturned",
      }
    )
      .then((r) => ({ status: "fulfilled" as const, value: r }))
      .catch((reason) => ({ status: "rejected" as const, reason })),
  ]);

  const headerByExpenseNum = new Map<
    string,
    {
      currency: string;
      rate: number;
      accountType: number | null;
      posted: boolean | null;
      isReturned: boolean;
    }
  >();
  if (headerSettled.status === "fulfilled") {
    for (const h of headerSettled.value.value) {
      const num = String(h.mserp_expensenum ?? "").trim();
      const cur = String(h.mserp_currencycode ?? "").trim().toUpperCase();
      const rate = Number(h.mserp_exchratesecond);
      const at = Number(h.mserp_accounttype);
      if (!num) continue;
      headerByExpenseNum.set(num, {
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
      });
    }
  } else {
    console.warn(
      "[actualExpenseRollup] expense-table header fetch failed — all expense lines will be dropped (cannot determine Vendor vs Customer):",
      headerSettled.reason
    );
  }

  onProgress?.({
    stage: "expense-line",
    status: "done",
    count: expResult.value.length,
  });
  onProgress?.({ stage: "aggregate", status: "running" });

  const rowsByExpenseNum = new Map<string, Record<string, unknown>[]>();
  let droppedExcludedCount = 0;
  let droppedNoHeaderCount = 0;
  let droppedUnknownAccountTypeCount = 0;
  let droppedDraftCount = 0;
  for (const r of expResult.value) {
    const en = String(r.mserp_expensenum ?? "").trim();
    if (!en) continue;
    const code = String(r.mserp_expenseid ?? "").trim();
    if (EXCLUDED_EXPENSE_NUMS.has(en) || (code && EXCLUDED_EXPENSE_IDS.has(code) && !EXCLUDED_ID_EXEMPT_NUMS.has(en))) {
      droppedExcludedCount += 1;
      continue;
    }
    const header = headerByExpenseNum.get(en);
    if (!header) {
      droppedNoHeaderCount += 1;
      continue;
    }
    if (header.posted === false) {
      droppedDraftCount += 1;
      continue;
    }
    if (
      header.accountType !== ACCOUNT_TYPE_CUSTOMER &&
      (header.accountType === null ||
        !COST_ACCOUNT_TYPES.has(header.accountType))
    ) {
      droppedUnknownAccountTypeCount += 1;
      continue;
    }
    if (!rowsByExpenseNum.has(en)) rowsByExpenseNum.set(en, []);
    rowsByExpenseNum.get(en)!.push(r);
  }
  const droppedTotal =
    droppedExcludedCount +
    droppedNoHeaderCount +
    droppedUnknownAccountTypeCount +
    droppedDraftCount;
  if (droppedTotal > 0) {
    console.info(
      `[actualExpenseRollup] kept ${expResult.value.length - droppedTotal}/${expResult.value.length} lines (dropped ${droppedExcludedCount} excluded-id, ${droppedNoHeaderCount} no-header, ${droppedUnknownAccountTypeCount} unknown-accounttype, ${droppedDraftCount} draft).`
    );
  }

  const rollup = new Map<
    string,
    Map<
      string,
      { totalUsd: number; rowCount: number; expenseNum: string; description: string }
    >
  >();
  const allLinkedProjids = new Set<string>([
    ...projToInventDimIds.keys(),
    ...projToProjnumExpenseNums.keys(),
  ]);
  let droppedDimMismatchCount = 0;
  const droppedSamples: string[] = [];
  const sample = (projid: string, en: string, code: string, why: string) => {
    if (droppedSamples.length >= 8) return;
    droppedSamples.push(`${projid} · ${en} · ${code} · ${why}`);
  };
  for (const projid of allLinkedProjids) {
    const projExpenseNums = new Set<string>();
    const dimDerivedEns = new Set<string>();
    const dimDerivedPairs = new Set<string>();
    const dimIds = projToInventDimIds.get(projid);
    if (dimIds) {
      for (const did of dimIds) {
        const ens = dimToExpenseNums.get(did);
        if (ens) for (const en of ens) dimDerivedEns.add(en);
        const pairs = dimToExpensePairs.get(did);
        if (pairs) for (const p of pairs) dimDerivedPairs.add(p);
      }
    }
    for (const en of dimDerivedEns) projExpenseNums.add(en);
    const pnEns = projToProjnumExpenseNums.get(projid);
    if (pnEns) for (const en of pnEns) projExpenseNums.add(en);
    if (projExpenseNums.size === 0) continue;

    if (!rollup.has(projid)) rollup.set(projid, new Map());
    const projMap = rollup.get(projid)!;

    for (const en of projExpenseNums) {
      const expRows = rowsByExpenseNum.get(en);
      if (!expRows) {
        sample(projid, en, "-", "no line survived the row gates");
        continue;
      }
      const header = headerByExpenseNum.get(en)!;
      const base = header.accountType === ACCOUNT_TYPE_CUSTOMER ? -1 : +1;
      const sign = returnedSign(base, header.isReturned, projid);
      for (const exr of expRows) {
        const expenseId = String(exr.mserp_expenseid ?? "").trim();
        if (!expenseId) continue;
        const linePid = String(exr.mserp_projectnum ?? "").trim();
        if (linePid && linePid !== projid && !isFixingProject(linePid)) {
          sample(projid, en, expenseId, `stamped to ${linePid}`);
          continue;
        }
        const pairDistributed = dimDerivedPairs.has(`${en}|${expenseId}`);
        if (!pairDistributed) {
          const ddv = String(exr.mserp_defaultdimensiondisplayvalue ?? "");
          if (!ddv.includes(projid)) {
            droppedDimMismatchCount += 1;
            sample(projid, en, expenseId, "dimension-mismatch (pair not distributed)");
            continue;
          }
        }
        const description = String(exr.mserp_description ?? "").trim();
        const rawAmount = Number(exr.mserp_amountcur);
        const nativeAmount = Number.isFinite(rawAmount) ? rawAmount : 0;
        const baseUsd =
          header.currency === "USD"
            ? nativeAmount
            : nativeAmount * header.rate;
        const amountUsd = sign * baseUsd;

        const existing = projMap.get(expenseId);
        if (existing) {
          existing.totalUsd += amountUsd;
          existing.rowCount += 1;
        } else {
          projMap.set(expenseId, {
            totalUsd: amountUsd,
            rowCount: 1,
            expenseNum: en,
            description,
          });
        }
      }
    }
  }

  if (droppedSamples.length > 0) {
    console.info(
      "[actualExpenseRollup] dropped line samples (max 8):",
      droppedSamples
    );
  }
  if (droppedDimMismatchCount > 0) {
    console.info(
      `[actualExpenseRollup] dropped ${droppedDimMismatchCount} projectnum-only line(s) failing the dimension cross-check (mistagged projectnum).`
    );
  }

  const result: ActualExpenseRollupRow[] = [];
  for (const [projectNo, expenseMap] of rollup) {
    const refMap = projRefMap.get(projectNo);
    for (const [expenseId, agg] of expenseMap) {
      result.push({
        projectNo,
        expenseId,
        expenseNum: agg.expenseNum,
        refExpenseId: refMap?.get(expenseId) ?? null,
        description: agg.description,
        totalUsd: agg.totalUsd,
        rowCount: agg.rowCount,
      });
    }
  }
  const extraCostRows = await extraCostPromise;
  if (extraCostRows.length > 0) result.push(...extraCostRows);

  onProgress?.({
    stage: "aggregate",
    status: "done",
    count: result.length,
  });
  return result;
}
