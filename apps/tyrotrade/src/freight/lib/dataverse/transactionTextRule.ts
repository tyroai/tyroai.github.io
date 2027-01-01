import type { DataverseClient } from "@/freight/lib/dataverse/client";
import { EXPENSE_ACCOUNT_MAP } from "@/freight/data/expenseAccounts";
import { NET_TRANSFER_COMPANIES, VIRMAN_EXEMPT } from "@/freight/lib/definitions/definitionsState";
import { isHoldingAllocation } from "@/freight/data/expenseCategoryLabels";

const EXCLUDED_TEXT_TERMS = ["yansitma", "virman"] as const;

const EXCLUDED_TEXT_EXEMPT_VOUCHERS: ReadonlySet<string> = VIRMAN_EXEMPT;

export const PREPAID_ACCOUNT_PREFIX = "180.";

const LINE_SET = "mserp_generaljournalaccountentrybientities";
const CHUNK = 50;

function foldTr(v: string): string {
  return v.replace(/[İIıi]/g, "i").toLowerCase();
}

export function isExcludedTransactionText(text: string): boolean {
  if (!text) return false;
  const folded = foldTr(text);
  return EXCLUDED_TEXT_TERMS.some((term) => folded.includes(term));
}

export function isVirmanOnly(text: string): boolean {
  const folded = foldTr(text ?? "");
  return folded.includes("virman") && !folded.includes("yansitma");
}

export function excludesByText(text: string, voucher: string, fromPrepaid: boolean, category = "", company = ""): boolean {
  if (!isExcludedTransactionText(text)) return false;
  if (NET_TRANSFER_COMPANIES.has(company.trim().toUpperCase())) return false;
  if (EXCLUDED_TEXT_EXEMPT_VOUCHERS.has(voucher.trim().toUpperCase())) return false;
  if (isHoldingAllocation(category) && !foldTr(text).includes("virman")) return false;
  return !(fromPrepaid && isVirmanOnly(text));
}

interface LineLike {
  mserp_generaljournalentry_bigint?: number | string;
  mserp_ledgeraccount?: string;
  mserp_text?: string;
}

export async function fetchPrepaidTransferIds(
  client: DataverseClient,
  lines: readonly LineLike[],
  headers: { has(id: string): boolean },
): Promise<Set<string>> {
  const ids = [
    ...new Set(
      lines
        .filter(
          (l) =>
            isVirmanOnly(l.mserp_text ?? "") &&
            EXPENSE_ACCOUNT_MAP.has((l.mserp_ledgeraccount ?? "").split("|")[0]),
        )
        .map((l) => String(l.mserp_generaljournalentry_bigint ?? ""))
        .filter((id) => id && headers.has(id)),
    ),
  ];
  const out = new Set<string>();
  for (let i = 0; i < ids.length; i += CHUNK) {
    const list = ids.slice(i, i + CHUNK).map((id) => `'${id.replace(/'/g, "''")}'`).join(",");
    const res = await client.listAll<{ mserp_generaljournalentry_bigint?: number | string }>(LINE_SET, {
      $select: "mserp_generaljournalentry_bigint",
      $filter:
        `Microsoft.Dynamics.CRM.In(PropertyName='mserp_generaljournalentry_bigint',PropertyValues=[${list}])` +
        ` and startswith(mserp_ledgeraccount,'${PREPAID_ACCOUNT_PREFIX}')`,
    });
    for (const r of res.value) {
      if (r.mserp_generaljournalentry_bigint != null) out.add(String(r.mserp_generaljournalentry_bigint));
    }
  }
  return out;
}
