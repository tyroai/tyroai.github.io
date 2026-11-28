import { dvApi } from "@/lib/dataverse";
import { currentDefinitions } from "./definitionsState";
import { refreshDefinitions } from "./definitionsLoader";
import {
  DEFINITION_SETS,
  definitionProblems,
  type AccountDef,
  type CompanyDef,
  type CostCenterDef,
  type Definitions,
  type VoucherRuleDef,
} from "./definitionsTable";

/**
 * Tanım tablolarına TEK yazma yüzeyi (Tanımlar sayfası, yalnız tam yönetici). Dataverse'te yazma
 * "tyroTrade Security Admin" rolünde; buradaki kapı yalnız ekranı korur, asıl kural sunucuda.
 *
 * ⚠️ Her yazma hesaplamayı değiştirir. Bu yüzden kayıttan ÖNCE değişiklik uygulanmış tanımlar
 * `definitionProblems` + anahtar tekilliği + bağ kontrolünden geçer; sorun varsa HİÇ yazılmaz.
 * Kayıttan sonra tanımlar yeniden yüklenir; Sabit Giderler rakamları sayfadaki Yenile ile tazelenir
 * (hesap önbelleği verinin çekildiği anda kurulur).
 */

export type DefinitionKind = keyof Definitions;
export type DefinitionItem = CompanyDef | CostCenterDef | AccountDef | VoucherRuleDef;

const OPT = 492150000;
const SOURCE_VALUE = { main: OPT, subsidiary: OPT + 1 } as const;
const RULE_VALUE = { exclude: OPT, include: OPT + 1, virmanExempt: OPT + 2 } as const;

/** Fiş kuralının tekil adı (`tyro_name`): tür | şirket | fiş | kategori | merkez (`seed.py` ile aynı). */
export function ruleKey(r: VoucherRuleDef): string {
  return [r.type, r.company, r.voucher, r.category, r.costCenter].join("|");
}

/** Satırın tablodaki tekil adı (alternatif anahtar). */
export function keyOf(kind: DefinitionKind, item: DefinitionItem): string {
  if (kind === "companies") return (item as CompanyDef).code;
  if (kind === "costCenters") return (item as CostCenterDef).raw;
  if (kind === "accounts") return (item as AccountDef).account;
  return ruleKey(item as VoucherRuleDef);
}

const orNull = (v: string) => (v.trim() ? v.trim() : null);

function bodyOf(kind: DefinitionKind, item: DefinitionItem): Record<string, unknown> {
  const name = keyOf(kind, item).trim();
  if (kind === "companies") {
    const c = item as CompanyDef;
    return { tyro_name: name, tyro_inreport: c.inReport, tyro_defaultcostcenter: orNull(c.defaultCostCenter), tyro_energysection: c.energy === true, tyro_sortorder: c.sort };
  }
  if (kind === "costCenters") {
    const c = item as CostCenterDef;
    return {
      tyro_name: name,
      tyro_canonical: c.canonical.trim() || name,
      tyro_parentgroup: orNull(c.parent),
      tyro_retiredfrom: orNull(c.retiredFrom),
      tyro_energysection: c.energy === true,
      tyro_sortorder: c.sort,
    };
  }
  if (kind === "accounts") {
    const a = item as AccountDef;
    return {
      tyro_name: name,
      tyro_category: a.category.trim(),
      tyro_accountname: a.name.trim(),
      tyro_source: SOURCE_VALUE[a.source],
      tyro_sortorder: a.sort,
    };
  }
  const r = item as VoucherRuleDef;
  return {
    tyro_name: name,
    tyro_ruletype: RULE_VALUE[r.type],
    tyro_company: orNull(r.company),
    tyro_voucher: r.voucher.trim(),
    tyro_category: orNull(r.category),
    tyro_costcenter: orNull(r.costCenter),
    tyro_sortorder: r.sort,
  };
}

/** Değişiklik uygulanmış tanımlar: `next` null ise `id`li satır silinir, `id` yoksa eklenir. */
function withChange(d: Definitions, kind: DefinitionKind, id: string | undefined, next: DefinitionItem | null): Definitions {
  const list = d[kind] as DefinitionItem[];
  const rest = id ? list.filter((x) => x.id !== id) : list;
  return { ...d, [kind]: next ? [...rest, next] : rest } as Definitions;
}

/**
 * Kayıttan önceki denetim; boş dizi = yazılabilir. Dönen metinler İngilizce teknik ayrıntıdır,
 * ekran bunları anahtar adıyla birlikte gösterir.
 */
export function changeProblems(kind: DefinitionKind, id: string | undefined, next: DefinitionItem | null): string[] {
  const d = currentDefinitions();
  if (!d) return ["definitions not loaded"];
  const after = withChange(d, kind, id, next);
  const out = definitionProblems(after);
  if (next) {
    const key = keyOf(kind, next).trim();
    if (!key || key.replace(/\|/g, "") === "") out.push("key is empty");
    const dup = (after[kind] as DefinitionItem[]).filter((x) => keyOf(kind, x).trim() === key).length > 1;
    if (dup) out.push(`duplicate: ${key}`);
  }
  const canon = new Set(after.costCenters.map((c) => c.canonical));
  for (const r of after.voucherRules) {
    if (r.type === "include" && r.costCenter && !canon.has(r.costCenter)) {
      out.push(`include rule ${r.voucher}: unknown cost center ${r.costCenter}`);
    }
  }
  return out;
}

/** Yeni satırın sırası: listenin sonu. */
export function nextSort(kind: DefinitionKind): number {
  const list = (currentDefinitions()?.[kind] ?? []) as DefinitionItem[];
  return list.reduce((m, x) => Math.max(m, x.sort), 0) + 1;
}

function guard(kind: DefinitionKind, id: string | undefined, next: DefinitionItem | null): void {
  const problems = changeProblems(kind, id, next);
  if (problems.length) throw new Error(problems.join("; "));
}

/** Ekler (`id` yok) ya da günceller; sonra tanımları yeniden yükler. */
export async function saveDefinition(kind: DefinitionKind, item: DefinitionItem): Promise<void> {
  guard(kind, item.id, item);
  const { set } = DEFINITION_SETS[kind];
  const body = JSON.stringify(bodyOf(kind, item));
  if (item.id) await dvApi(`/${set}(${item.id})`, { method: "PATCH", body });
  else await dvApi(`/${set}`, { method: "POST", body });
  await refreshDefinitions();
}

/** Siler; kalan tanımlar geçerli değilse (ör. merkeze bağlı şirket) yazmadan reddeder. */
export async function deleteDefinition(kind: DefinitionKind, id: string): Promise<void> {
  guard(kind, id, null);
  await dvApi(`/${DEFINITION_SETS[kind].set}(${id})`, { method: "DELETE" });
  await refreshDefinitions();
}
