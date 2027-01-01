import { getDataverseClient } from "./index";


const SETUP_SET = "mserp_paxexpensesetupentities";

const cache = new Map<string, string | null>();

export function primeExpenseNames(entries: Array<{ code: string; name: string }>): void {
  for (const { code, name } of entries) {
    const c = (code ?? "").trim();
    const n = (name ?? "").trim();
    if (c && n && !cache.get(`::${c}`)) cache.set(`::${c}`, n);
  }
}

export function isExpenseCode(value: string | null | undefined): boolean {
  const v = (value ?? "").trim();
  return v.length > 0 && /^\d+$/.test(v);
}

function keyOf(company: string, code: string): string {
  return `${(company ?? "").trim().toLowerCase()}::${code.trim()}`;
}

const SELECT = "mserp_dataareaid,mserp_expenseid,mserp_name";

const CODE_CHUNK = 50;

function esc(v: string): string {
  return v.replace(/'/g, "''");
}

function orClause(field: string, values: string[]): string {
  return `(${values.map((v) => `${field} eq '${esc(v)}'`).join(" or ")})`;
}

function absorb(rows: Record<string, unknown>[]): void {
  for (const row of rows) {
    const company = String(row.mserp_dataareaid ?? "").trim().toLowerCase();
    const code = String(row.mserp_expenseid ?? "").trim();
    const name = String(row.mserp_name ?? "").trim();
    if (!code || !name) continue;
    if (company && !cache.has(`${company}::${code}`)) cache.set(`${company}::${code}`, name);
    if (!cache.has(`::${code}`)) cache.set(`::${code}`, name);
  }
}

async function applyLookup(codes: string[], companyClause?: string): Promise<void> {
  const client = getDataverseClient();
  const group = companyClause
    ? "(mserp_dataareaid,mserp_expenseid,mserp_name)"
    : "(mserp_expenseid,mserp_name)";
  for (let i = 0; i < codes.length; i += CODE_CHUNK) {
    const chunk = codes.slice(i, i + CODE_CHUNK);
    const filter = companyClause
      ? `${companyClause} and ${orClause("mserp_expenseid", chunk)}`
      : orClause("mserp_expenseid", chunk);
    try {
      const res = await client.list<Record<string, unknown>>(SETUP_SET, {
        $apply: `filter(${filter})/groupby(${group})`,
      });
      absorb(res.value);
    } catch (err) {
      console.warn("[expenseNames] $apply reddedildi, düz filtreye düşülüyor", err);
      const res = await client.list<Record<string, unknown>>(SETUP_SET, {
        $filter: filter,
        $select: SELECT,
      });
      absorb(res.value);
    }
  }
}

export async function loadExpenseNames(
  pairs: { company: string; code: string }[]
): Promise<boolean> {
  const missing = pairs.filter(
    (p) =>
      isExpenseCode(p.code) &&
      !cache.has(keyOf(p.company, p.code)) &&
      !cache.has(`::${p.code.trim()}`)
  );
  if (missing.length === 0) return false;

  const codes = [...new Set(missing.map((p) => p.code.trim()))];
  const companies = [
    ...new Set(missing.map((p) => p.company).filter(Boolean).map((c) => c.trim().toLowerCase())),
  ];

  if (companies.length > 0) {
    try {
      await applyLookup(codes, orClause("mserp_dataareaid", companies));
    } catch (err) {
      console.warn(
        "[expenseNames] şirket kırılımlı arama düştü (muhtemelen cdm_company yetkisi), şirketsiz tura düşülüyor",
        err,
      );
    }
  }
  const unresolved = codes.filter((c) => cache.get(`::${c}`) == null);
  if (unresolved.length > 0) {
    await applyLookup(unresolved);
  }

  for (const p of missing) {
    const k = keyOf(p.company, p.code);
    if (!cache.has(k)) cache.set(k, null);
    const ck = `::${p.code.trim()}`;
    if (!cache.has(ck)) cache.set(ck, null);
  }
  return true;
}

export function expenseLabel(company: string, value: string | null | undefined): string {
  const v = (value ?? "").trim();
  if (!v) return "";
  if (!isExpenseCode(v)) return v;
  return cache.get(keyOf(company, v)) ?? cache.get(`::${v}`) ?? v;
}
