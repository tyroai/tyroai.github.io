import { nextSort } from "@/freight/lib/definitions/definitionsWrite"

/**
 * Düzenleme penceresinin alanları, tablo başına. Seçilebilen her değer (merkez, kategori, grup)
 * mevcut tanımlardan gelir: yazım hatası bir rakamı sessizce değiştirmesin. Sıra (`sort`) formda
 * yok: yeni satır listenin sonuna eklenir, düzenlenen satır yerini korur.
 */

const canonicals = (defs) => [...new Set(defs.costCenters.map((c) => c.canonical))].sort((a, b) => a.localeCompare(b, "en"))
const categories = (defs) => [...new Set(defs.accounts.map((a) => a.category))].sort((a, b) => a.localeCompare(b, "tr"))
const parents = (defs) => [...new Set(defs.costCenters.map((c) => c.parent).filter(Boolean))].sort()

/** Sekme kimliği → tablo türü (`Definitions` anahtarı). */
export const KIND_OF_TAB = { companies: "companies", centers: "costCenters", accounts: "accounts", rules: "voucherRules" }

/**
 * Alan türleri: `text` (eş aralıklı `mono` olabilir), `select` (`options(defs)`; `optional` boş
 * seçeneği ekler), `toggle` (evet/hayır), `date`, `suggest` (serbest metin + öneri listesi).
 * `when(item)`: alan yalnız bu koşulda görünür (ör. kural türüne göre).
 */
export const FIELDS = {
  companies: [
    { key: "code", type: "text", mono: true, required: true, labelKey: "defs.f.companyCode" },
    { key: "inReport", type: "toggle", labelKey: "defs.f.inReport" },
    { key: "defaultCostCenter", type: "select", optional: true, options: canonicals, labelKey: "defs.f.defaultCenter", hintKey: "defs.f.defaultCenter.hint" },
    { key: "energy", type: "toggle", labelKey: "defs.f.companyEnergy", hintKey: "defs.f.companyEnergy.hint" },
  ],
  costCenters: [
    { key: "raw", type: "text", required: true, labelKey: "defs.f.erpName", hintKey: "defs.f.erpName.hint" },
    { key: "canonical", type: "suggest", options: canonicals, labelKey: "defs.f.canonical", hintKey: "defs.f.canonical.hint" },
    { key: "parent", type: "suggest", options: parents, labelKey: "defs.f.parent" },
    { key: "retiredFrom", type: "date", labelKey: "defs.f.retiredFrom", hintKey: "defs.f.retiredFrom.hint" },
    { key: "energy", type: "toggle", labelKey: "defs.f.energy", hintKey: "defs.f.energy.hint" },
  ],
  accounts: [
    { key: "account", type: "text", mono: true, required: true, labelKey: "defs.f.accountCode" },
    { key: "name", type: "text", required: true, labelKey: "defs.f.accountName" },
    { key: "category", type: "select", options: categories, required: true, labelKey: "defs.f.category" },
    { key: "source", type: "select", options: () => ["main", "subsidiary"], optionLabelKey: "defs.source", labelKey: "defs.f.source" },
  ],
  voucherRules: [
    { key: "type", type: "select", options: () => ["exclude", "include", "virmanExempt"], optionLabelKey: "defs.ruleType", labelKey: "defs.f.ruleType" },
    { key: "voucher", type: "text", mono: true, required: true, labelKey: "defs.f.voucher" },
    { key: "company", type: "text", mono: true, labelKey: "defs.f.company", when: (r) => r.type !== "virmanExempt" },
    { key: "category", type: "select", options: categories, required: true, labelKey: "defs.f.category", when: (r) => r.type === "exclude" },
    { key: "costCenter", type: "select", options: canonicals, required: true, labelKey: "defs.f.costCenter", when: (r) => r.type === "include" },
  ],
}

/** Boş yeni satır. */
export function blankItem(kind) {
  const sort = nextSort(kind)
  if (kind === "companies") return { code: "", inReport: true, defaultCostCenter: "", energy: false, sort }
  if (kind === "costCenters") return { raw: "", canonical: "", parent: "", retiredFrom: "", energy: false, sort }
  if (kind === "accounts") return { account: "", name: "", category: "", source: "main", sort }
  return { type: "exclude", company: "", voucher: "", category: "", costCenter: "", sort }
}

/**
 * Kayıt biçimine indirger: boşluklar kırpılır, şirket kodu küçük, fiş büyük harf (ERP yazımı);
 * merkezin ekran adı boşsa ERP adıdır; kural türünün kullanmadığı alanlar boşaltılır.
 */
export function normalize(kind, item) {
  const s = (v) => String(v ?? "").trim()
  if (kind === "companies") return { ...item, code: s(item.code).toLowerCase(), defaultCostCenter: s(item.defaultCostCenter), energy: item.energy === true }
  if (kind === "costCenters") {
    const raw = s(item.raw)
    return { ...item, raw, canonical: s(item.canonical) || raw, parent: s(item.parent), retiredFrom: s(item.retiredFrom), energy: item.energy === true }
  }
  if (kind === "accounts") return { ...item, account: s(item.account), name: s(item.name), category: s(item.category) }
  const type = item.type
  return {
    ...item,
    voucher: s(item.voucher).toUpperCase(),
    company: type === "virmanExempt" ? "" : s(item.company).toLowerCase(),
    category: type === "exclude" ? s(item.category) : "",
    costCenter: type === "include" ? s(item.costCenter) : "",
  }
}

/** Formda eksik zorunlu alan var mı (görünen alanlar arasında). */
export function missingRequired(kind, item) {
  return FIELDS[kind].some((f) => f.required && (!f.when || f.when(item)) && !String(item[f.key] ?? "").trim())
}
