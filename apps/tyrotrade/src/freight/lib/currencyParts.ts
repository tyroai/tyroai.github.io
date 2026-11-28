import { getNumberLocale } from "@/lib/numberLocale";

/**
 * Para birimi glifini SAYIDAN ayırır.
 *
 * `format.ts`e dokunulmadı bilerek: oradaki `formatCurrency` /
 * `formatAccountingCurrency` yorumları PBI ile satır satır
 * karşılaştırılabilirliğin sözleşmesidir. Bu modül aynı metni üretir,
 * yalnızca glifi ayrı bir parçaya koyar ki arayüz onu bir kademe geri
 * çekebilsin (`.num-unit`).
 */
export interface CurrencyParts {
  /** Eksi/artı işareti — para birimi glifinin ÖNÜNE basılır ve tam
   *  mürekkeple çizilir; sayının işareti bir birim değildir. */
  sign: string;
  /** Sayının ÖNÜNDEKİ para birimi glifi (en-US: "$"). */
  pre: string;
  /** Rakamın kendisi — işaret ve ayraçlar dahil. */
  body: string;
  /** Sayının ARKASINDAKİ para birimi glifi (tr-TR: " $"). */
  post: string;
  /** Muhasebe biçiminde negatifin parantezleri. Bunlar `.num-unit` ile
   *  SÖNDÜRÜLMEZ: parantez, negatifliğin renk dışındaki tek işaretidir. */
  paren: boolean;
}

/**
 * ⚠️ İŞARET AYRI TUTULUR. İki canlı locale'de de biçim `-$98.765`:
 * eksi, para birimi glifinin ÖNÜNDE. İşareti gövdeye yazmak sırayı
 * `$-98.765` yapıyordu (ölçüldü, tr ve en). Bu yüzden `sign` kendi
 * alanında durur ve çağıran onu `pre`den ÖNCE basar.
 */
function split(parts: Intl.NumberFormatPart[]): {
  sign: string;
  pre: string;
  body: string;
  post: string;
} {
  let sign = "";
  let pre = "";
  let body = "";
  let post = "";
  let seenNum = false;
  for (const p of parts) {
    if (p.type === "minusSign" || p.type === "plusSign") {
      if (seenNum) body += p.value;
      else sign += p.value;
      continue;
    }
    if (p.type === "currency" || p.type === "literal") {
      if (seenNum) post += p.value;
      else pre += p.value;
      continue;
    }
    seenNum = true;
    body += p.value;
  }
  return { sign, pre, body, post };
}

export function formatCurrencyParts(
  amount: number,
  currency = "USD",
  opts?: { maximumFractionDigits?: number },
): CurrencyParts {
  const parts = new Intl.NumberFormat(getNumberLocale(), {
    style: "currency",
    currency,
    maximumFractionDigits: opts?.maximumFractionDigits ?? 0,
  }).formatToParts(amount);
  return { ...split(parts), paren: false };
}

/**
 * Muhasebe biçimi — `formatAccountingCurrency` ile AYNI çıktı, parçalı.
 * Negatif tutar mutlak değeriyle biçimlenir ve `paren` işaretlenir;
 * parantezleri ÇAĞIRAN basar (tam mürekkep, tam punto).
 */
export function formatAccountingCurrencyParts(
  amount: number,
  currency = "USD",
  opts?: { maximumFractionDigits?: number },
): CurrencyParts {
  const p = formatCurrencyParts(Math.abs(amount), currency, opts);
  return amount < 0 ? { ...p, paren: true } : p;
}
