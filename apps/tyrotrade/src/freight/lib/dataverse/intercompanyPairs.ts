/**
 * Grup içi transferin İŞARETSİZ yarısı.
 *
 * Intercompany satırlar `mserp_intercompanyinventtransid` ile tanınır ve
 * düşer. ERP bu alanı bazen transferin yalnız TEK yarısına yazıyor: satış
 * yarısı işaretli düşer, alış yarısı işaretsiz kalır ve dış alım sayılır, yani
 * aynı kargonun maliyeti iki kez düşülür.
 *
 * Kural: işaretsiz bir sipariş, karşı tarafı grup şirketiyse VE aynı projede
 * öteki tarafta aynı para birimi ve aynı toplamla işaretli bir sipariş varsa,
 * transferin öteki yarısıdır ve o da düşer. İki şart birlikte aranır:
 * - yalnız tutar eşleşmesi dış tedarikçiyi de yakalıyor (back-to-back satışta
 *   grup içi fiyat dış alım fiyatına eşit olabiliyor),
 * - yalnız grup şirketi adı, ikiye bölünmüş seferleri bozuyor (satış bir
 *   projede, alış başka projede; proje kârları anlamsızlaşır).
 *
 * Ayrıntı ve ölçüm: docs/features/em-bakis.md.
 */

export interface InvoiceSide {
  entitySet: string;
  projField: string;
  idField: string;
  nameField: string;
}

export const SALES_SIDE: InvoiceSide = {
  entitySet: "mserp_tryaicustinvoicetransentities",
  projField: "mserp_etgtryprojid",
  idField: "mserp_salesid",
  nameField: "mserp_salesname",
};

export const PURCHASE_SIDE: InvoiceSide = {
  entitySet: "mserp_tryaivendinvoicetransentities",
  projField: "mserp_purchtable_etgtryprojid",
  idField: "mserp_purchid",
  nameField: "mserp_purchtable_purchname",
};

/** Grup içi işaretli ama gerçekleşen ALIŞA sayılan siparişler.
 *
 *  Grup içi alış normalde düşer: satan grup şirketinin satışıyla aynı hareketin
 *  iki yarısıdır. Buradaki siparişlerin satış yarısı projede YOK (satıcı grup
 *  şirketi zincirin dışında, ör. Türkiye'deki TYRO Tahıl), yani düşünce
 *  projenin tek alış maliyeti kayboluyor. Genel kural yapılmadı: aynı ölçüt eski
 *  projelerde karşılıklı alış-satışları da içeri alıyordu (docs/features/em-bakis.md).
 *  Sipariş bazlı, `FINANCING_ORDER_EXCEPTIONS` gibi; her okuma yolu sayar.
 *
 *  ⚠️ İKİ REPO BİRLİKTE: `tyro-project-mcp` → `INTERCOMPANY_PURCHASE_EXCEPTIONS`. */
export const INTERCOMPANY_PURCHASE_EXCEPTIONS: ReadonlySet<string> = new Set([
  "AFZTAS000004917", // PRJ000002796 — TYRO Tahıl'dan alış, fatura DIH2026000000369
])

/** Alış tarafının grup içi filtresi (eski yol): düz kural, istisna siparişleri
 *  için `or mserp_purchid eq …` ile genişletilmiş. */
export const PURCHASE_IC_FILTER =
  "(mserp_intercompanyinventtransid eq null or mserp_intercompanyinventtransid eq ''" +
  [...INTERCOMPANY_PURCHASE_EXCEPTIONS].map((id) => ` or mserp_purchid eq '${id}'`).join("") +
  ")";

/** `NON_INTERCOMPANY_FILTER`ın tersi: alan dolu (boş dize de "yok" demek). */
export const IC_FLAGGED_FILTER =
  "(mserp_intercompanyinventtransid ne null and mserp_intercompanyinventtransid ne '')";

/** TRD-FTB zincirinde intercompany olarak görünen şirketlerin ad kökleri.
 *  Önekle eşleşir: ERP adı satırda kesiyor ("… - SAMSUN SERBEST") ve aynı
 *  şirketi farklı yazıyor ("SAN.VE" / "SAN. VE"). SAMA bilerek yok: ona yapılan
 *  satışı Power BI dış satış sayıyor. */
const GROUP_COMPANY_STEMS = [
  "ARASAFZE",
  "ARASAGIDA",
  "DANEMGIDA",
  "KULLANILMAYACAKDARA",
  "MESOPOTAMIAAGROGIDA",
  "MESOPOTAMIAFZE",
  "PAGODATRADING",
  "SILLATRADING",
  "TYROAGROGIDA",
  "TYROEMTRADING",
  "TYROGRAIN",
  "TYROTAHILVEYEM",
];

const FOLD: Record<string, string> = {
  İ: "I", ı: "I", Ş: "S", ş: "S", Ğ: "G", ğ: "G",
  Ü: "U", ü: "U", Ö: "O", ö: "O", Ç: "C", ç: "C",
};

export function normalizeCompanyName(name: unknown): string {
  return String(name ?? "")
    .replace(/[İıŞşĞğÜüÖöÇç]/g, (c) => FOLD[c])
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
}

export function isGroupCompanyName(name: unknown): boolean {
  const n = normalizeCompanyName(name);
  return n.length > 0 && GROUP_COMPANY_STEMS.some((s) => n.startsWith(s));
}

export function orderPairKey(projid: unknown, currency: unknown, amount: number): string {
  const p = String(projid ?? "").trim();
  const c = String(currency ?? "").trim().toUpperCase();
  return `${p}|${c}|${Math.round(amount * 100)}`;
}

type Row = Record<string, unknown>;

interface OrderTotal {
  projid: unknown;
  currency: unknown;
  name: unknown;
  total: number;
}

/** Satırları (ya da groupby satırlarını) sipariş başına toplar. */
function orderTotals(rows: readonly Row[], side: InvoiceSide, amountField: string) {
  const byId = new Map<string, OrderTotal>();
  for (const r of rows) {
    const id = String(r[side.idField] ?? "");
    if (!id) continue;
    const amount = Number(r[amountField]) || 0;
    const cur = byId.get(id);
    if (cur) cur.total += amount;
    else
      byId.set(id, {
        projid: r[side.projField],
        currency: r.mserp_currencycode,
        name: r[side.nameField],
        total: amount,
      });
  }
  return byId;
}

/** İşaretli siparişlerin eşleşme anahtarları. `skipProjids`teki projeler
 *  eşleştirilmez (satış istisnası: orada işaretli satış gerçekleşen sayılıyor);
 *  gerçekleşene sayılan istisna alışları da eşleşmez. */
export function flaggedOrderKeys(
  rows: readonly Row[],
  side: InvoiceSide,
  skipProjids: readonly string[] = [],
  amountField = "total"
): Set<string> {
  const skip = new Set(skipProjids);
  const keys = new Set<string>();
  for (const [id, o] of orderTotals(rows, side, amountField)) {
    if (skip.has(String(o.projid ?? "").trim()) || INTERCOMPANY_PURCHASE_EXCEPTIONS.has(id)) continue;
    keys.add(orderPairKey(o.projid, o.currency, o.total));
  }
  return keys;
}

/** İşaretsiz satırlar içinde transferin öteki yarısı olan siparişler. */
export function internalHalfOrderIds(
  rows: readonly Row[],
  side: InvoiceSide,
  flaggedOpposite: ReadonlySet<string>,
  amountField = "total"
): Set<string> {
  const ids = new Set<string>();
  if (flaggedOpposite.size === 0) return ids;
  for (const [id, o] of orderTotals(rows, side, amountField)) {
    if (o.total === 0 || !isGroupCompanyName(o.name) || INTERCOMPANY_PURCHASE_EXCEPTIONS.has(id)) continue;
    if (flaggedOpposite.has(orderPairKey(o.projid, o.currency, o.total))) ids.add(id);
  }
  return ids;
}

/** (proje, para birimi, sipariş) groupby satırlarını (proje, para birimi)na
 *  toplar; `skip`teki siparişler (finansman, transferin öteki yarısı) düşer. */
export function rollUpByProject(
  rows: readonly Row[],
  side: InvoiceSide,
  skip: ReadonlySet<string>,
  withQty: boolean
): Row[] {
  const rolled = new Map<string, Row>();
  for (const r of rows) {
    if (skip.has(String(r[side.idField] ?? ""))) continue;
    const projid = String(r[side.projField] ?? "");
    if (!projid) continue;
    const currency = String(r.mserp_currencycode ?? "");
    const key = `${projid}::${currency}`;
    const acc =
      rolled.get(key) ??
      ({ [side.projField]: projid, mserp_currencycode: currency, total: 0, cnt: 0, ...(withQty ? { qty: 0 } : {}) } as Row);
    acc.total = (acc.total as number) + (Number(r.total) || 0);
    acc.cnt = (acc.cnt as number) + (Number(r.cnt) || 0);
    if (withQty) acc.qty = (acc.qty as number) + (Number(r.qty) || 0);
    rolled.set(key, acc);
  }
  return [...rolled.values()];
}
