/**
 * Finansman siparişleri — gerçekleşene GİRMEYEN satış/alış siparişleri ve
 * bunun bilinçli istisnası. `refreshAll.ts`ten ayrıldı (dosya boyu sınırı).
 */
import type { DataverseClient } from "@/freight/lib/dataverse";

/** Finansman işaretli ama gerçekleşene SAYILAN siparişler.
 *
 *  Finansman siparişi (`mserp_etgordertype = 200000007` / satırda
 *  `mserp_isfinancing = 1`) gerçekleşene girmez. Buradaki siparişler o kuralın
 *  bilinçli istisnası: ERP'de finansman işaretli ama gerçek bir geri alış /
 *  yeniden satış olan ve operasyonun net K&Z'ye girmesini istediği siparişler.
 *  İki yerde uygulanır — `fetchFinancingOrderIds` (eski zincirin kara listesi)
 *  ve v2 `realizedSide` (satırdaki işaret) — yani her okuma yolu onları sayar.
 *  Ölçüm ve gerekçe: docs/features/em-bakis.md → "Finansman işaretli ama
 *  SAYILAN siparişler".
 *
 *  ⚠️ İKİ REPO BİRLİKTE: `tyro-project-mcp` → `FINANCING_ORDER_EXCEPTIONS`
 *  (`src/tyro_mcp/tools/projects.py`) aynı siparişleri taşır. */
export const FINANCING_ORDER_EXCEPTIONS: ReadonlySet<string> = new Set([
  "TMESPO000001098", // PRJ000002646 KASTRO — SAMA'dan geri alış
  "TMESSO000007545", // PRJ000002646 KASTRO — ANATA'ya yeniden satış
])

/** Numeric option-set code for `mserp_etgordertype === "Finansman"`
 *  on this TYRO tenant — verified against the live Dataverse
 *  instance by probing both `mserp_tryaisalestableentities` and
 *  `mserp_tryaipurchtableentities` headers. Both use the same
 *  option-set vocabulary; code 200000007 carries the FormattedValue
 *  "Finance sales" (which the F&O TR UI translates to "Finansman").
 *
 *  Hardcoded because:
 *  - Discovery (groupby) doesn't return the FormattedValue annotation
 *    on F&O virtual-entity aggregate responses, so we'd otherwise
 *    have to probe each distinct code separately.
 *  - The metadata is stable enough to commit to — if F&O admins add
 *    or renumber order types, this constant is the one place to
 *    update.
 *
 *  If a future schema change moves the code, watch for empty
 *  realised-sales / realised-purchase totals in the data inspector
 *  and re-verify with a `$top=1` probe via DevTools. */
const FINANCING_ORDER_TYPE_CODE = 200000007;

/**
 * Fetch every salesid / purchid on `entitySet`'s header whose
 * `mserp_etgordertype` matches the financing code. Single
 * server-side filter — fast even on 100K-row tables because the
 * server filters before paging.
 *
 * Returns `[]` only when the tenant truly carries no financing
 * orders (or when the hardcoded code has drifted out of sync —
 * see `FINANCING_ORDER_TYPE_CODE` above).
 */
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
