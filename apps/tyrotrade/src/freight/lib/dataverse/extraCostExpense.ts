import type { DataverseClient } from "./client";

export const EXTRACOST_ENTITY = "mserp_dmoaiextextracostdistributingentities";

const EXTRACOST_COLUMNS = [
  "mserp_dmosubprojectid",
  "mserp_extracostentryno",
  "mserp_expensename",
  "mserp_expenseid",
  "mserp_currencycode",
  "mserp_distribuitionamountreporting",
  "mserp_transdate",
] as const;

export async function fetchExtraCostExpenseRows(
  client: DataverseClient,
  projectNo: string
): Promise<Record<string, unknown>[]> {
  const res = await client.listAll<Record<string, unknown>>(EXTRACOST_ENTITY, {
    $filter: `mserp_dmosubprojectid eq '${projectNo}'`,
    $select: EXTRACOST_COLUMNS.join(","),
  });

  const out: Record<string, unknown>[] = [];
  for (const r of res.value) {
    const usd = Number(r.mserp_distribuitionamountreporting);
    if (!Number.isFinite(usd)) continue;
    const name = String(r.mserp_expensename ?? "").trim();
    out.push({
      mserp_expensenum: String(r.mserp_extracostentryno ?? "").trim(),
      mserp_expenseid: String(r.mserp_expenseid ?? "").trim(),
      mserp_description: name,
      mserp_refexpenseid: name,
      mserp_amountcur: usd,
      mserp_amountcur_usd: usd,
      mserp_currencycode: "USD",
      mserp_datefinancial: r.mserp_transdate ?? null,
      mserp_extracost: true,
      mserp_projectnum: projectNo,
    });
  }
  return out;
}
