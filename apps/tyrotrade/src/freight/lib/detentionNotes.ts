/**
 * Gemi planının DEMURAJ NOTLARINDAN detention tutarı ayıklar.
 *
 * Detention'ın ERP'de kendi alanı YOK. Operasyon 2026-09-28'den beri tutarı
 * gemi planının iki serbest metin alanına yazıyor — yükleme tarafı
 * (`mserp_trydemurragereasondesc`) ve tahliye tarafı
 * (`mserp_trydischargedemurragedesc`) — ve kalıp şu:
 *
 *   Demurrage: 253,819.44 USD
 *   Demurrage:  - Detention: 341,500 USD
 *
 * ⚠️ **KÖK EŞLEŞİR, TAM KELİME DEĞİL** (`demurrage.ts`in kuralının aynısı):
 * `DETEN` / `DETAN` → Detention · DETENTION · detansiyon. Kökten sonra
 * YALNIZ ayraç (`:` `-` `=` boşluk) ve hemen ardından bir SAYI gelirse
 * tutar sayılır. Ölçüldü (2026-09-29, alanın tamamı, 589 satır): yeni
 * kalıpla yazılmış tek kayıt `PRJ000002694` (341.500 USD); öteki iki
 * "detention" kaydı 2025'in serbest metni —
 * `Detention - due to low water level. 8500usd per day` — ve kökten sonra
 * sayı değil KELİME geldiği için bilinçli olarak EŞLEŞMEZ.
 *
 * ⚠️ **GÜNLÜK ORAN TOPLAM DEĞİLDİR.** Tutarın ardından `per day` · `/day` ·
 * `daily` · `günlük` · `pd` geliyorsa o bir ORANDIR ve sayılmaz; bir oranı
 * toplamla toplamak kartın cevabını bozardı.
 *
 * ⚠️ **YALNIZ USD.** Kart USD konuşuyor ve notta kur yok; birimsiz tutar USD
 * kabul edilir (alandaki 78 tutarlı notun 75'i USD, üçü EUR). EUR/TL yazılmış
 * bir detention SESSİZCE DÜŞMEZ: `skipped` olarak döner ve kanca konsola
 * yazar.
 */

export interface DetentionAmount {
  /** Ayıklanmış tutar (USD). */
  usd: number;
  /** Eşleşen metin parçası — teşhis için. */
  match: string;
}

export interface DetentionParse {
  amounts: DetentionAmount[];
  /** USD dışı bir para birimiyle yazılmış tutarlar — sayılmadı. */
  skipped: string[];
}

/** Kök + ayraç + sayı + (isteğe bağlı) para birimi. */
const DETENTION_RE =
  /DET[EA]N\p{L}*[\s:：=\-–—]*((?:\d[\d.,'\s]*\d)|\d)\s*(USD|US\$|\$|EUR|€|EURO|TL|TRY|₺)?/giu;

/** Tutardan hemen sonra geliyorsa ORANDIR. */
const RATE_AFTER = /^\s*(?:\/\s*(?:day|gün)|per\s*day|p\.?\s*d\b|daily|günlük|a\s*day)/i;

export function parseDetention(text: string | null | undefined): DetentionParse {
  const out: DetentionParse = { amounts: [], skipped: [] };
  if (!text) return out;
  for (const m of text.matchAll(DETENTION_RE)) {
    const rawNum = m[1];
    const currency = (m[2] ?? "").toUpperCase();
    const after = text.slice((m.index ?? 0) + m[0].length);
    if (RATE_AFTER.test(after)) continue;
    const value = parseAmount(rawNum);
    if (value == null || value <= 0) continue;
    if (currency && currency !== "USD" && currency !== "US$" && currency !== "$") {
      out.skipped.push(m[0].trim());
      continue;
    }
    out.amounts.push({ usd: value, match: m[0].trim() });
  }
  return out;
}

/**
 * Serbest metindeki tutarı sayıya çevirir. Alanda İKİ yerel biçim birden var
 * (ölçüldü): `341,500` · `253,819.44` (ABD) ve `817.521,59` · `5.036,11`
 * (TR), üstüne `14 806` (boşluklu) ve `136,527,78` (hatalı ama okunur).
 *
 * Kural: iki ayraç da varsa SONUNCU ondalıktır. Tek tür ayraç varsa, son
 * grup 3 hane ve öteki gruplar da 3 haneyse binliktir; son grup 1-2 haneyse
 * ondalıktır.
 */
export function parseAmount(raw: string): number | null {
  const s = raw.replace(/[\s']/g, "");
  if (!/^\d[\d.,]*$/.test(s)) return null;
  const lastDot = s.lastIndexOf(".");
  const lastComma = s.lastIndexOf(",");
  if (lastDot >= 0 && lastComma >= 0) {
    const dec = lastDot > lastComma ? "." : ",";
    const thou = dec === "." ? "," : ".";
    return toNumber(s.split(thou).join("").replace(dec, "."));
  }
  const sep = lastDot >= 0 ? "." : lastComma >= 0 ? "," : null;
  if (!sep) return toNumber(s);
  const groups = s.split(sep);
  const last = groups[groups.length - 1];
  const middle = groups.slice(1, -1);
  if (last.length === 3 && middle.every((g) => g.length === 3)) {
    return toNumber(groups.join(""));
  }
  if (last.length >= 1 && last.length <= 2) {
    return toNumber(`${groups.slice(0, -1).join("")}.${last}`);
  }
  return null;
}

function toNumber(s: string): number | null {
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}
