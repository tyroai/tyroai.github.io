/**
 * Seferin GÖRÜNEN gemi adı — E.M Bakış'taki "Ödeme Bekleyen Gemiler" ve
 * "Gemi Demurajı & Detention" kartlarının ORTAK kuralı. İki kart aynı sefere
 * aynı adı demeli; kural bu yüzden tek yerde.
 *
 * Sıra: gemi planının gemi adı → proje adındaki "MV …" → BOŞ (kart "—" yazar).
 *
 * ⚠️ **`mserp_trydescription` AD DEĞİL, NOT** (2026-10-21, sahada bildirildi:
 * PRJ000002803 kartta "ETS : 2nd Oct" diye görünüyordu). Eski kural gemi adı
 * boşsa bu alana düşüyordu. Ölçüldü (gemi planı): iki alanın da dolu olduğu
 * 218 satırın HİÇBİRİNDE açıklama gemi adıyla aynı değil — içerik "TAHLİYE VE
 * İTHALAT TAMAMLANDI", "DP Despatch: 35.312,47 USD", "Shipment Period: …"
 * gibi operasyon notları. 2803 gemisi henüz atanmamış bir konteyner
 * sevkiyatı ("Nomination is pending.").
 *
 * ⚠️ **PROJE ADI GEMİYİ ÇOĞU ZAMAN TAŞIR**: TRD-FTB'nin 464 projesinin
 * 167'sinde "MV <ad>" geçiyor (ör. `LDC//MESO//45K BRZ SOYBEAN//MV IDA` —
 * PRJ000001482'nin gemi planı satırı YOK, detention'ı yalnız faturadan
 * geliyor). "MV TBN"/"TBA" (henüz atanmadı) ad sayılmaz. Ölçüldü
 * (2026-10-21): gemi planında adı boş 14 TRD-FTB seferinin hiçbirinin proje
 * adında MV yok — onlar "—" yazar.
 *
 * ⚠️ Proje NUMARASINA düşülmez: kartlar numarayı zaten adın altında basıyor,
 * ikinci kez yazmak satırı "PRJ… / PRJ…" diye tekrarlatıyordu.
 */

function readStr(r: Record<string, unknown>, k: string): string {
  const v = r[k];
  return typeof v === "string" ? v : v == null ? "" : String(v);
}

/** Boş, "—" ya da yalnız rakam (lookup RecId'si) olan değer ad değildir. */
function isUsableName(v: string): boolean {
  const t = v.trim();
  return t.length > 0 && t !== "—" && !/^\d[\d\s,.]*$/.test(t);
}

/** "MV" / "M/V" / "M.V." ardından gelen ad, bir sonraki "/" ya da " - "e kadar. */
const MV_RE = /(?:^|[/\s])M[./]?\s?V\.?\s+([^/]+)/i;
const PLACEHOLDER_RE = /^(TBN|TBA)\b/i;

export function vesselFromProjectName(name: string | null | undefined): string {
  const m = (name ?? "").match(MV_RE);
  if (!m) return "";
  const v = m[1].split(/\s[-–]\s/)[0].trim();
  return isUsableName(v) && !PLACEHOLDER_RE.test(v) ? v : "";
}

/** Proje (ve alt proje → ebeveyninin) adı. */
export function buildProjectNameLookup(
  projectRows: Record<string, unknown>[],
  subProjectRows: Record<string, unknown>[]
): Map<string, string> {
  const out = new Map<string, string>();
  for (const p of projectRows) {
    const id = readStr(p, "mserp_projid").trim();
    const name = readStr(p, "mserp_projname").trim();
    if (id && name) out.set(id, name);
  }
  for (const sp of subProjectRows) {
    const id = readStr(sp, "mserp_subprojectid").trim();
    const parent = out.get(readStr(sp, "mserp_projid").trim());
    if (id && parent && !out.has(id)) out.set(id, parent);
  }
  return out;
}

/**
 * Proje → gemi adı. Gemi planı satırı olmayan projeler (ör. yalnız faturası
 * olan bir detention) proje adından çözülür. Ad yoksa haritada YOK — çağıran
 * boş dizeye düşer ve kart "—" yazar.
 */
export function buildVesselLabelLookup(
  shipRows: Record<string, unknown>[],
  projectNames: ReadonlyMap<string, string>
): Map<string, string> {
  const out = new Map<string, string>();
  for (const s of shipRows) {
    const projectNo = readStr(s, "mserp_tryshipprojid").trim();
    if (!projectNo || out.has(projectNo)) continue;
    const fv = s["mserp_vessel@OData.Community.Display.V1.FormattedValue"];
    const label = [
      readStr(s, "mserp_vesselname"),
      typeof fv === "string" ? fv : "",
    ].find(isUsableName);
    if (label) out.set(projectNo, label.trim());
  }
  for (const [projectNo, name] of projectNames) {
    if (out.has(projectNo)) continue;
    const v = vesselFromProjectName(name);
    if (v) out.set(projectNo, v);
  }
  return out;
}
