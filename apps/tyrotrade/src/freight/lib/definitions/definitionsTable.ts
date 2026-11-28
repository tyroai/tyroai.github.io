import { applyDefinitions } from "./definitionsState";

/**
 * Tanım tablolarının şeması ve satır biçimi (Dataverse tyro ortamı, `TyroTrade` çözümü). Sabit Giderler'in
 * kapsamı — şirketler, maliyet merkezleri, gider hesapları, fiş istisnaları — kodda değil burada:
 * paket girişsiz indirilebildiği için kurum yapısı pakete yazılmaz. Tablolar
 * `scripts/definitions/setup_tables.py` ile kurulur, `seed.py` ile doldurulur.
 *
 * `Definitions` şekli `tests/fixtures/trade-definitions.json` ile birebir aynıdır: tablodan okunan
 * içerik dosyayla karşılaştırılabilsin, testler de aynı dosyayla çalışsın.
 */

export interface CompanyDef {
  /** Dataverse satır kimliği (düzenleme/silme); anlık görüntüde yok. */
  id?: string;
  code: string;
  inReport: boolean;
  /** İştirakin satırlarının yazılacağı merkez; boşsa satırın kendi merkezi. */
  defaultCostCenter: string;
  /**
   * Yalnız tyroEnergy'nin şirketi: raporlanan merkezle girilmiş her fişi (HQ - SHARED COSTS dahil)
   * tyroEnergy'de, Trade'de hiç görünmez (`sectionOf`). Merkez uydurulmaz; satır kendi merkeziyle gelir.
   */
  energy: boolean;
  sort: number;
}

export interface CostCenterDef {
  id?: string;
  /** ERP'deki ham ad (sorgu ve yetki bu adla). */
  raw: string;
  /** Ekrandaki ad; birden çok ham ad aynı satırda birleşebilir. */
  canonical: string;
  /** Üst grup (ör. TRADING CO); boşsa grupsuz. */
  parent: string;
  /** Bu tarihten (YYYY-AA-GG) sonraki satırlar sayılmaz; boşsa emekli değil. */
  retiredFrom: string;
  /** tyroEnergy bölümünün Sabit Giderler'inde görünür (o ekran YALNIZ bunları gösterir). */
  energy: boolean;
  sort: number;
}

export type AccountSource = "main" | "subsidiary";

export interface AccountDef {
  id?: string;
  account: string;
  category: string;
  name: string;
  source: AccountSource;
  sort: number;
}

export type VoucherRuleType = "exclude" | "include" | "virmanExempt";

export interface VoucherRuleDef {
  id?: string;
  type: VoucherRuleType;
  company: string;
  voucher: string;
  category: string;
  costCenter: string;
  sort: number;
}

export interface Definitions {
  companies: CompanyDef[];
  costCenters: CostCenterDef[];
  accounts: AccountDef[];
  voucherRules: VoucherRuleDef[];
}

const OPT = 492150000;
const SOURCE_BY_VALUE: Record<number, AccountSource> = { [OPT]: "main", [OPT + 1]: "subsidiary" };
const RULE_BY_VALUE: Record<number, VoucherRuleType> = {
  [OPT]: "exclude",
  [OPT + 1]: "include",
  [OPT + 2]: "virmanExempt",
};

export const DEFINITION_SETS = {
  companies: {
    set: "tyro_tradecompanies",
    idColumn: "tyro_tradecompanyid",
    select: "tyro_tradecompanyid,tyro_name,tyro_inreport,tyro_defaultcostcenter,tyro_energysection,tyro_sortorder",
  },
  costCenters: {
    set: "tyro_tradecostcenters",
    idColumn: "tyro_tradecostcenterid",
    select: "tyro_tradecostcenterid,tyro_name,tyro_canonical,tyro_parentgroup,tyro_retiredfrom,tyro_energysection,tyro_sortorder",
  },
  accounts: {
    set: "tyro_tradeexpenseaccounts",
    idColumn: "tyro_tradeexpenseaccountid",
    select: "tyro_tradeexpenseaccountid,tyro_name,tyro_category,tyro_accountname,tyro_source,tyro_sortorder",
  },
  voucherRules: {
    set: "tyro_tradevoucherrules",
    idColumn: "tyro_tradevoucherruleid",
    select: "tyro_tradevoucherruleid,tyro_ruletype,tyro_company,tyro_voucher,tyro_category,tyro_costcenter,tyro_sortorder",
  },
} as const;

/** Tablonun sorgu yolu: sıra `tyro_sortorder`la, kodda listelendiği sırada. */
export function definitionPath(key: keyof typeof DEFINITION_SETS): string {
  const { set, select } = DEFINITION_SETS[key];
  return `/${set}?$select=${select}&$orderby=tyro_sortorder asc`;
}

type Row = Record<string, unknown>;

const text = (v: unknown): string => (typeof v === "string" ? v.trim() : "");
const num = (v: unknown): number => (typeof v === "number" ? v : Number(v ?? 0));
/** Kimlik yalnız satırda varsa yazılır: anlık görüntüyle karşılaştırma kimliksiz yapılır. */
const idOf = (r: Row, col: string): { id?: string } => (typeof r[col] === "string" ? { id: r[col] as string } : {});

/** Dört tablonun ham satırlarından `Definitions`. Tanınmayan seçenek değeri satırı düşürmez, hata verir. */
export function parseDefinitions(rows: Record<keyof Definitions, Row[]>): Definitions {
  return {
    companies: rows.companies.map((r) => ({
      ...idOf(r, "tyro_tradecompanyid"),
      code: text(r.tyro_name),
      inReport: r.tyro_inreport === true,
      defaultCostCenter: text(r.tyro_defaultcostcenter),
      energy: r.tyro_energysection === true,
      sort: num(r.tyro_sortorder),
    })),
    costCenters: rows.costCenters.map((r) => ({
      ...idOf(r, "tyro_tradecostcenterid"),
      raw: text(r.tyro_name),
      canonical: text(r.tyro_canonical) || text(r.tyro_name),
      parent: text(r.tyro_parentgroup),
      retiredFrom: text(r.tyro_retiredfrom),
      energy: r.tyro_energysection === true,
      sort: num(r.tyro_sortorder),
    })),
    accounts: rows.accounts.map((r) => {
      const source = SOURCE_BY_VALUE[num(r.tyro_source)];
      if (!source) throw new Error(`definitions: unknown account source ${String(r.tyro_source)}`);
      return {
        ...idOf(r, "tyro_tradeexpenseaccountid"),
        account: text(r.tyro_name),
        category: text(r.tyro_category),
        name: text(r.tyro_accountname),
        source,
        sort: num(r.tyro_sortorder),
      };
    }),
    voucherRules: rows.voucherRules.map((r) => {
      const type = RULE_BY_VALUE[num(r.tyro_ruletype)];
      if (!type) throw new Error(`definitions: unknown voucher rule ${String(r.tyro_ruletype)}`);
      return {
        ...idOf(r, "tyro_tradevoucherruleid"),
        type,
        company: text(r.tyro_company),
        voucher: text(r.tyro_voucher),
        category: text(r.tyro_category),
        costCenter: text(r.tyro_costcenter),
        sort: num(r.tyro_sortorder),
      };
    }),
  };
}

/**
 * Hesaba girmeden önceki sağlık kontrolü. Boş bir şirket ya da hesap listesi sorguyu "hepsi" ya da
 * "hiçbiri"ne çevirirdi; okunamayan tablo boş rapor değil HATA olmalı ("soramadık ≠ veri yok").
 */
export function definitionProblems(d: Definitions): string[] {
  const out: string[] = [];
  if (!d.companies.some((c) => c.inReport)) out.push("no report companies");
  if (d.costCenters.length === 0) out.push("no cost centers");
  if (d.accounts.length === 0) out.push("no expense accounts");
  const raws = new Set(d.costCenters.map((c) => c.raw));
  for (const c of d.companies) {
    if (c.defaultCostCenter && !d.costCenters.some((x) => x.canonical === c.defaultCostCenter)) {
      out.push(`company ${c.code}: unknown cost center ${c.defaultCostCenter}`);
    }
  }
  for (const r of d.voucherRules) {
    if (!r.voucher) out.push(`voucher rule without voucher (${r.type})`);
    if (r.type === "exclude" && !r.category) out.push(`exclude rule ${r.voucher}: category missing`);
    if (r.type === "include" && !r.costCenter) out.push(`include rule ${r.voucher}: cost center missing`);
  }
  if (raws.size !== d.costCenters.length) out.push("duplicate cost center names");
  return out;
}

type Rows = Record<keyof Definitions, Record<string, unknown>[]>;

/** Dört tablonun ham satırları; `fetchPath` tarayıcıda `dvApi`, sunucuda uygulama belirteciyle. */
export async function fetchDefinitionRows(
  fetchPath: (path: string) => Promise<unknown>,
): Promise<Rows> {
  const keys = Object.keys(DEFINITION_SETS) as Array<keyof Definitions>;
  const results = await Promise.all(keys.map((k) => fetchPath(definitionPath(k))));
  const out = {} as Rows;
  keys.forEach((k, i) => {
    const value = (results[i] as { value?: unknown } | null)?.value;
    if (!Array.isArray(value)) throw new Error(`definitions: ${DEFINITION_SETS[k].set} returned no rows array`);
    out[k] = value as Record<string, unknown>[];
  });
  return out;
}

/** Doğrular ve kapları doldurur. Sorun varsa HİÇBİR kap değişmez, hata fırlar. */
export function applyCheckedDefinitions(d: Definitions): void {
  const problems = definitionProblems(d);
  if (problems.length) throw new Error(`definitions invalid: ${problems.join("; ")}`);
  applyDefinitions(d);
}
