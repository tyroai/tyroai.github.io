import type { DataverseClient } from "@/freight/lib/dataverse";

export const FINANCING_ORDER_EXCEPTIONS: ReadonlySet<string> = new Set([])

const FINANCING_ORDER_TYPE_CODE = 200000007;

export async function fetchFinancingOrderIds(
  client: DataverseClient,
  entitySet: string,
  idField: "mserp_salesid" | "mserp_purchid"
): Promise<string[]> {
  const result = await client.listAll<Record<string, unknown>>(entitySet, {
    $filter: `mserp_etgordertype eq ${FINANCING_ORDER_TYPE_CODE}`,
    $select: idField,
  });
  return result.value
    .map((r) => String(r[idField] ?? "").trim())
    .filter((s) => s.length > 0 && !FINANCING_ORDER_EXCEPTIONS.has(s));
}
