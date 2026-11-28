import { parseAmount } from "@/freight/lib/detentionNotes";

/**
 * Gemi planının DEMURAJ NOTLARINDAN tahmini demuraj tutarı ayıklar.
 *
 * Operasyon faturası henüz kesilmemiş demurajı gemi planının iki serbest metin
 * alanına yazıyor — yükleme (`mserp_trydemurragereasondesc`) ve tahliye
 * (`mserp_trydischargedemurragedesc`); fatura kesilince not KALAN tutarla
 * güncelleniyor (iş kuralı). Detention aynı alanlarda yaşıyor
 * (`detentionNotes.ts`) ve burada SAYILMAZ.
 *
 * ⚠️ **ALAN SERBEST METİN — KURAL ÖLÇÜLMÜŞ YAZIMLARDAN.** TRD-FTB
 * kapsamındaki 50 dolu notun hepsi okundu; biçimler:
 *
 *   `13,343.75 USD` · `6.872,40` · `$562,500.00` · `67,238.89$`   → düz tutar
 *   `Demurrage: 253,819.44 USD` · `Demurrage: USD 2.500.000,00`   → etiket + tutar
 *   `Detention: $918.000,00  Demurrage: $252,000.00`              → yalnız demuraj
 *   `276 065,08 usd usd demurrage at loadport …`                  → tutar + etiket
 *   `4 699 912,50 usd (1657287,50 usd detention + … + 1060125 usd demurrage)`
 *                                                                  → yalnız 1.060.125
 *   `13343,75 usd despatch in seller's favor (…)`                 → despatch, SAYILMAZ
 *   `Detention: 1,490,367.90 USD`                                 → detention, SAYILMAZ
 *   `310 927.14 usd, couldn't get the release from K2, …`         → düz tutar ("K2" değil)
 *
 * Kural iki dallı:
 *
 * 1. **Metinde demuraj kelimesi VARSA** (`DEMUR`/`DEMOR` kökü) yalnız o
 *    kelimeye BAĞLI tutar sayılır: kelimeden sonra iki nokta varsa ardındaki
 *    tutar (`Demurrage: X`), yoksa hemen önündeki tutar (`X usd demurrage`).
 *    Metindeki öteki tutarlar (genel toplam, yansıtılan kısım, detention)
 *    sayılmaz — notun kendisi onları ayrı adlandırıyor.
 * 2. **Kelime YOKSA** not demuraj alanına yazılmış düz bir tutardır ve
 *    para birimiyle yazılmış her tutar sayılır — ama metinde detention,
 *    despatch, faiz gibi BAŞKA bir şeyin adı geçiyorsa hiçbiri sayılmaz
 *    (tutarın neye ait olduğu belirsiz). Para birimsiz bir sayı yalnız notun
 *    TAMAMIYSA tutar sayılır (`6.872,40`); aksi hâlde "K2", "2 fatura" gibi
 *    sayılar tutar sanılırdı.
 *
 * ⚠️ **GÜNLÜK ORAN VE USD DIŞI** `detentionNotes.ts`in kuralıyla aynı: oran
 * sayılmaz, EUR/TL yazılmış tutar `skipped` döner ve kanca konsola yazar.
 */

export interface NoteAmount {
  usd: number;
  /** Eşleşen metin parçası — teşhis için. */
  match: string;
}

export interface NoteParse {
  amounts: NoteAmount[];
  /** USD dışı bir para birimiyle yazılmış tutarlar — sayılmadı. */
  skipped: string[];
}

const CUR = String.raw`(?:USD|US\$|\$|EURO|EUR|€|TL|TRY|₺)`;
/** Boşlukla binlik ayrılmış (`4 699 912,50`) ya da noktalı/virgüllü sayı. */
const NUM = String.raw`\d{1,3}(?:[ \u00a0]\d{3})+(?:[.,]\d{1,2})?|\d[\d.,']*\d|\d`;
/** Para tutarı: [para birimi] sayı [k] [para birimi]. Önü harf/rakam olamaz ("K2"). */
const MONEY = new RegExp(
  String.raw`(?<![\p{L}\d.,])(?:(${CUR})\s*)?(${NUM})(?:\s*(k)(?![\p{L}]))?(?:\s*(${CUR})(?![\p{L}]))?`,
  "giu"
);

const DEMURRAGE_WORD = /DEM[UO]R\p{L}*/giu;
/** Demuraj OLMAYAN bir şeyin adı — kelimesiz notta tutarın sahibini belirsizleştirir.
 *  (`DİSPEÇ` despatch'in Türkçesi, `GEÇ ÖDEME` gecikme bedeli.) */
const OTHER_WORD =
  /DET[EA]N|DESPATCH|DISPATCH|DESPAT|D[İI]SPE[ÇC]|FA[İI]Z|INTEREST|\bSOH\b|GE[ÇC]\s*[ÖO]DEME/iu;
/** Kelimesiz notta "ödendi / fatura kesilmiş" — tutar bir TAHMİN değil, faturanın kaydı. */
const BILLED_WORD = /[ÖO]DEND[İI]|\bPAID\b|FATURA\p{L}*\s+KES|FATURALAN|INVOICED/iu;
/** Tutardan hemen sonra geliyorsa ORANDIR (`detentionNotes.ts` ile aynı). */
const RATE_AFTER = /^\s*(?:\/\s*(?:day|gün)|per\s*day|p\.?\s*d\b|daily|günlük|a\s*day)/i;

interface Money {
  start: number;
  end: number;
  value: number;
  currency: string;
  text: string;
}

function readMoney(m: RegExpExecArray | RegExpMatchArray): Money | null {
  const start = m.index ?? 0;
  let value = parseAmount(m[2]);
  if (value == null) return null;
  // "250k" binliktir; gruplanmış bir sayının yanındaki "k" ise yazım hatası
  // (sahada `202 035,67 k usd`) ve yok sayılır.
  if (m[3] && /^\d{1,3}(?:[.,]\d+)?$/.test(m[2].trim())) value *= 1000;
  return {
    start,
    end: start + m[0].length,
    value,
    currency: (m[4] ?? m[1] ?? "").toUpperCase(),
    text: m[0].trim(),
  };
}

function allMoney(text: string): Money[] {
  const out: Money[] = [];
  for (const m of text.matchAll(MONEY)) {
    const money = readMoney(m);
    if (money) out.push(money);
  }
  return out;
}

/** Etiketten SONRA: `Demurrage: X` · `Demurrage Amount : USD X`. */
const AFTER_COLON = new RegExp(
  String.raw`^(?:\s+(?:amount|tutar\p{L}*))?(?:\s*[:：=\-–—])+\s*`,
  "iu"
);
/** Etiketten ÖNCE: `X usd demurrage` · `$X disport demurrage` · `X k usd usd demurrage`.
 *  Para birimi ŞART — `19 AGUST DEMURAJ BAŞLANGIÇ`taki 19 bir tarih. */
const BEFORE = new RegExp(
  String.raw`(?:^|[^\p{L}\d.,])(${CUR}\s*(?:${NUM})(?:\s*k)?(?:\s*${CUR})*|(?:${NUM})(?:\s*k)?(?:\s*${CUR})+)(?:\s+\p{L}{1,10})?\s*$`,
  "iu"
);
/** Etiketten sonra iki nokta yoksa: `DEMURAJ 65.121,88 usd` · `demurrage AROUND 8000 USD`.
 *  Araya en çok bir kelime girer ve para birimi ŞART. */
const AFTER_PLAIN = new RegExp(String.raw`^\s*(\p{L}{1,12}\s+)?(?=(?:${CUR}\s*)?\d)`, "iu");

function moneyAt(text: string, at: number): Money | null {
  MONEY.lastIndex = at;
  const m = MONEY.exec(text);
  MONEY.lastIndex = 0;
  return m && m.index === at ? readMoney(m) : null;
}

function labelledAmounts(text: string): Money[] {
  const out: Money[] = [];
  const taken = new Set<number>();
  const push = (m: Money | null) => {
    if (m && !taken.has(m.start)) {
      taken.add(m.start);
      out.push(m);
    }
  };
  for (const w of text.matchAll(DEMURRAGE_WORD)) {
    const end = (w.index ?? 0) + w[0].length;
    const rest = text.slice(end);
    const colon = AFTER_COLON.exec(rest);
    if (colon) {
      // İki nokta varsa tutar ARDINDADIR; ardında tutar yoksa (`Demurrage:  -
      // Detention: …`) bu etiket boştur, öndeki bir tutara düşülmez.
      push(moneyAt(text, end + colon[0].length));
      continue;
    }
    const before = BEFORE.exec(text.slice(0, w.index ?? 0));
    if (before && !OTHER_WORD.test(before[0])) {
      const at = (w.index ?? 0) - before[0].length + before[0].indexOf(before[1]);
      push(moneyAt(text, at));
      continue;
    }
    const plain = AFTER_PLAIN.exec(rest);
    if (plain && !(plain[1] && OTHER_WORD.test(plain[1]))) {
      const m = moneyAt(text, end + plain[0].length);
      if (m?.currency) push(m);
    }
  }
  return out;
}

export function parseDemurrageNote(text: string | null | undefined): NoteParse {
  const out: NoteParse = { amounts: [], skipped: [] };
  const s = (text ?? "").trim();
  if (!s) return out;

  let found: Money[];
  DEMURRAGE_WORD.lastIndex = 0;
  if (DEMURRAGE_WORD.test(s)) {
    DEMURRAGE_WORD.lastIndex = 0;
    found = labelledAmounts(s);
  } else if (OTHER_WORD.test(s) || BILLED_WORD.test(s)) {
    found = [];
  } else {
    const money = allMoney(s);
    found = money.filter(
      (m) => m.currency !== "" || (money.length === 1 && m.text === s)
    );
  }

  for (const m of found) {
    if (RATE_AFTER.test(s.slice(m.end))) continue;
    if (!(m.value > 0)) continue;
    if (m.currency && m.currency !== "USD" && m.currency !== "US$" && m.currency !== "$") {
      out.skipped.push(m.text);
      continue;
    }
    out.amounts.push({ usd: m.value, match: m.text });
  }
  return out;
}
