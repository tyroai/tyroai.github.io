/**
 * Kişinin ŞİRKETİ İK görünümünden (saf; satırlar görevliden, `hooks/useHrCompany.js`). Self Servis profili,
 * Ekibim, izin formu ve sohbetteki izin formu şirketi buradan okur;
 * okunamazsa (yetki yok, kayıt yok, belirsiz) çağıran Graph'ın `companyName`ına düşer. Görünüm
 * Anasayfa tebrikleriyle aynı İK çalışan görünümü (görevli okur).
 *
 * EŞLEŞME ÖNCE PERSONNEL NUMBER, SONRA MAIL — ölçüldü (687 ERP kullanıcısı):
 * - Görünümde personnel number tekil (1.257 satır, 1.257 numara); mail değil — 3 kişi iki şirkette
 *   iki ayrı çalışan kaydıyla duruyor (ör. TEMA + EDGA) ve doğrusu kişinin ERP kaydındaki numara.
 * - Kişinin ERP numarasıyla (çalışan tablosu → `borax_oldemplid`) 588'i bulunuyor,
 *   yalnız maille 479'u: görünümde 536 adres `@tyroholding.onmicrosoft.com`.
 * - Numara yoksa ve aynı maille birden çok şirket dönerse ŞİRKET SEÇİLMEZ (null): uydurmaktansa
 *   Graph'ın değeri kalır.
 */

const text = (v) => String(v ?? "").trim()
const lower = (v) => text(v).toLowerCase()

/**
 * Görevlinin görünüm satırı (`mail`, `personnel`, `companyCode`, `companyName`) →
 * `{ personnel, mail, code, name }`; şirketi olmayan satır null.
 */
export function toCompany(row) {
  const code = text(row?.companyCode).toUpperCase()
  if (!code) return null
  return {
    personnel: text(row.personnel),
    mail: lower(row.mail),
    code,
    name: text(row.companyName),
  }
}

/**
 * Kişinin şirketi → `{ code, name }` ya da null. `list`: `toCompany` çıktıları (aynı satır iki
 * sorgudan gelebilir). Önce personnel number; yoksa adresle eşleşen TEK şirket.
 */
export function pickCompany(list, { personnel, addresses } = {}) {
  const rows = (list ?? []).filter(Boolean)
  const number = text(personnel)
  const exact = number && rows.find((r) => r.personnel === number)
  if (exact) return { code: exact.code, name: exact.name }
  const mails = new Set((addresses ?? []).map(lower).filter(Boolean))
  const byMail = rows.filter((r) => r.mail && mails.has(r.mail))
  const codes = [...new Set(byMail.map((r) => r.code))]
  return codes.length === 1 ? { code: byMail[0].code, name: byMail[0].name } : null
}
