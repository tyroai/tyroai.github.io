import { getDataverseClient } from "@/freight/lib/dataverse";
import type { LiveFxRates } from "@/freight/lib/finance/fxRates";

/**
 * F&O'nun günlük kur tablosunu çeker.
 *
 * Kaynak iki sanal entity: kurlar `mserp_exchangeratebientities`, para birimi
 * çiftleri `mserp_exchangeratecurrencypairbientities`. İkisi çiftin RecId'si
 * üzerinden bağlı (`mserp_exchangeratecurrencypair` → `mserp_sourcekey`).
 *
 * KUR TİPİ: TCMB Satış. F&O'da sekiz tip var (Varsayılan, Bütçe, Kapanış,
 * Ortalama, TCMB Alış/Satış, TCMB Efektif Alış/Satış) ve aynı çift birden çok
 * tipte tanımlı. Power BI'ın rakamı TCMB Satış ile birebir tutuyor (ölçüldü:
 * PRJ000002788, 2026-08-21, EUR/USD 1,1695) — rapor hangi tipi kullanıyorsa
 * uygulamanın da onu kullanması gerekiyor, yoksa iki ekran iki sayı gösterir.
 *
 * DEĞER 100 İLE ÇARPILMIŞ saklanıyor (`displayFactor` = Hundred), o yüzden
 * 100'e bölünüyor. Ham 116,95 → 1,1695.
 *
 * TRY TERS ÇEVRİLİYOR: TCMB Satış'ta `TRY → USD` çifti YOK, yalnız
 * `USD → TRY` var. Uygulama USD'ye çevirdiği için çarpan 100/ham oluyor.
 */

/** Çift RecId'leri — hepsi TCMB Satış tipinde (RecId 5637144581).
 *  Tip zaten çiftin kimliğine gömülü, ayrıca filtrelenmiyor.
 * Ortamlar arası sabit (F&O RecId'leri taşınıyor). */
const DIRECT_PAIRS: Record<string, number> = {
  EUR: 5637146171,
  GBP: 5637146180,
  RUB: 5637146192,
  IQD: 5637146184,
};

/** Yalnızca ters yönde tanımlı olanlar: çarpan = 100 / ham. */
const INVERTED_PAIRS: Record<string, number> = {
  TRY: 5637146139, // USD → TRY
};

/** Tablonun kapsadığı ilk yıl — daha eskisi için elle yazılmış yedek var. */
const FROM_DATE = "2021-01-01T00:00:00Z";

interface RateRow {
  mserp_exchangerate?: number | null;
  mserp_validfrom?: string | null;
}

async function ratesForPair(pairKey: number): Promise<Array<[string, number]>> {
  const res = await getDataverseClient().listAll<RateRow>("mserp_exchangeratebientities", {
    $select: "mserp_exchangerate,mserp_validfrom",
    $filter: `mserp_exchangeratecurrencypair eq ${pairKey} and mserp_validfrom ge ${FROM_DATE}`,
    $orderby: "mserp_validfrom asc",
  });
  const out: Array<[string, number]> = [];
  for (const r of res.value) {
    const raw = Number(r.mserp_exchangerate);
    const from = r.mserp_validfrom;
    if (!Number.isFinite(raw) || raw === 0 || !from) continue;
    out.push([String(from).slice(0, 10), raw]);
  }
  return out;
}

/**
 * Bütün desteklenen para birimlerinin günlük çarpanlarını döndürür.
 *
 * Çiftler PARALEL çekiliyor: beşi de birbirinden bağımsız ve sıraya dizmek
 * yenilemeye beş tur ekliyordu.
 */
export async function fetchLiveFxRates(): Promise<LiveFxRates> {
  const jobs: Array<Promise<[string, Record<string, number>]>> = [];

  for (const [code, key] of Object.entries(DIRECT_PAIRS)) {
    jobs.push(
      ratesForPair(key).then(([...rows]) => {
        const byDate: Record<string, number> = {};
        for (const [date, raw] of rows) byDate[date] = raw / 100;
        return [code, byDate] as [string, Record<string, number>];
      })
    );
  }
  for (const [code, key] of Object.entries(INVERTED_PAIRS)) {
    jobs.push(
      ratesForPair(key).then(([...rows]) => {
        const byDate: Record<string, number> = {};
        for (const [date, raw] of rows) byDate[date] = 100 / raw;
        return [code, byDate] as [string, Record<string, number>];
      })
    );
  }

  const settled = await Promise.allSettled(jobs);
  const out: LiveFxRates = {};
  for (const s of settled) {
    // Bir para biriminin düşmesi ötekileri götürmez: eksik kalan yedek
    // tabloya düşer, gelenler doğru kurla hesaplanır.
    if (s.status === "fulfilled" && Object.keys(s.value[1]).length > 0) {
      out[s.value[0]] = s.value[1];
    }
  }
  return out;
}
