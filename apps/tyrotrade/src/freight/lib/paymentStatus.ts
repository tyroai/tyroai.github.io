/**
 * "Ödeme Durumu" (`mserp_trypaymentstatus`) serbest metin bir alandır.
 *
 * F&O'da tip kısıtı yok; kullanıcılar durum yazıyor ("ÖDENDİ", "Pending",
 * "Tamamlandı"), ve 2026-08 itibarıyla kalan bakiyeyi de AYNI alana, metnin
 * içine karıştırarak girmeye başlıyorlar: "Pending 50.000", "50.000 USD
 * kaldı", "%50 ödendi, kalan 30.000". Bu dosya o metinden tutarı çıkarır.
 *
 * Eskiden değer SADECE bir tutarsa kabul ediliyordu ve karışık metin `null`
 * dönüyordu — yani yukarıdaki üç örneğin üçü de görünmezdi.
 *
 * Ölçüm (2026-08-12, 269 dolu kayıt, 49 farklı değer): o gün hiçbir kayıtta
 * saf tutar yoktu. Rakam içeren 10 kayıt vardı ama hepsi YÜZDEYDİ — "%100
 * PAYMENT RECEIVED", "%50 ÖDENDİ KALAN BEKLİYOR", "%90 ULAŞTI". Yüzde tutar
 * değildir; "%50"yi "50 USD bakiye" diye göstermek uydurma bir rakam üretmek
 * olurdu. Ama artık reddedilen şey METNİN TAMAMI değil, yalnızca yüzdeye
 * bitişik SAYI: "%50 ödendi, kalan 30.000" hem yüzde hem gerçek bakiye taşır
 * ve 30.000 gösterilmelidir. O ölçümdeki 10 kaydın hiçbirinde yüzde dışında
 * sayı yok, dolayısıyla hepsi bugün de `null` döner.
 *
 * Üç şey daha bilinçli olarak elenir:
 *
 *  • TARİHLER. "Pending 15.08.2026" bir tutar taşımaz; tarih kalıbındaki
 *    sayı atlanır, yoksa 15,08 diye bir bakiye uydururduk.
 *  • SIFIR VE NEGATİF. Bakiye pozitiftir; "0" bir durum ifadesidir.
 *  • BOŞLUKLU BİNLİK. "50 000" 50 değil 50.000'dir. Ayrıştırmasaydık ilk
 *    parçayı okuyup 50 gösterirdik — yanlış bir rakam, hiç rakam
 *    göstermemekten kötüdür. Yalnızca TAM 3 haneli gruplar birleştirilir,
 *    o yüzden "50 USD 000" ya da "15 08 2026" bundan etkilenmez.
 */

/** Para birimi işaretleri — tutarın yanında yazılmış olabilir. */
const CURRENCY = "usd|eur|try|tl|\\$|€|₺";

/**
 * Sayı adayı: rakamla başlayıp rakamla biten, arasında yalnızca nokta/virgül
 * bulunan dizi. Boşluk KABUL EDİLMEZ (bkz. dosya başı).
 */
const NUMBER_TOKEN = /\d[\d.,]*\d|\d/g;

/** "15.08.2026", "1.5.26" — gün/ay/yıl kalıbı. Tutar değildir. */
const DATE_LIKE = /^\d{1,2}[.,]\d{1,2}[.,]\d{2,4}$/;

/**
 * Bir sayı adayını tutara çevirir. Binlik/ondalık ayıracı hem TR ("12.500,00")
 * hem EN ("12,500.00") biçiminde okunur.
 */
function toAmount(token: string): number | null {
  const digitsOnly = token.replace(/[^\d]/g, "");
  if (!digitsOnly) return null;

  // Ondalık ayıracı: son geçen "," ya da "." — hangisi sonraysa o.
  const sep = Math.max(token.lastIndexOf(","), token.lastIndexOf("."));
  let normalised: string;
  if (sep === -1) {
    normalised = digitsOnly;
  } else {
    const decimals = token.slice(sep + 1).replace(/[^\d]/g, "");
    // 3 haneli "ondalık" aslında binlik ayıracıdır: "12.500" = 12500.
    normalised =
      decimals.length === 3
        ? digitsOnly
        : `${token.slice(0, sep).replace(/[^\d]/g, "")}.${decimals}`;
  }

  const n = Number(normalised);
  return Number.isFinite(n) && n > 0 ? n : null;
}

/**
 * Ödeme durumu metnindeki kalan bakiyeyi bulur.
 *
 * @returns Pozitif tutar, ya da metinde tutar yoksa `null`.
 *
 * Kabul: "12500", "12.500,00", "Pending 50.000", "50.000 USD kaldı",
 *        "%50 ödendi, kalan 30.000"
 * Ret:   "ÖDENDİ", "Pending", "%50 ÖDENDİ KALAN BEKLİYOR", "0", "-1200",
 *        "Pending 15.08.2026"
 */
export function parsePaymentBalance(status: string | null | undefined): number | null {
  // Boşlukla ayrılmış binlik grupları önce birleştirilir: "1 250 000" tek bir
  // sayı adayı hâline gelir. Grup TAM 3 hane olmalı ve ardından rakam
  // gelmemeli, yoksa tarih ve karışık diziler de birleşirdi.
  const raw = (status ?? "")
    .trim()
    .replace(/(\d)\s(\d{3})(?!\d)/g, "$1$2")
    .replace(/(\d)\s(\d{3})(?!\d)/g, "$1$2");
  if (!raw) return null;

  const currencyBefore = new RegExp(`(?:${CURRENCY})\\s*$`, "i");
  const currencyAfter = new RegExp(`^\\s*(?:${CURRENCY})`, "i");

  let best: number | null = null;
  let bestHasCurrency = false;

  NUMBER_TOKEN.lastIndex = 0;
  for (let m = NUMBER_TOKEN.exec(raw); m; m = NUMBER_TOKEN.exec(raw)) {
    const token = m[0];
    if (DATE_LIKE.test(token)) continue;

    const before = raw.slice(0, m.index);
    const after = raw.slice(m.index + token.length);

    // Yüzdeye bitişik sayı tutar değildir — iki yazım da yakalanır:
    // "%50" (önde) ve "50%" (arkada).
    if (/%\s*$/.test(before) || /^\s*%/.test(after)) continue;
    // "-1200" negatiftir; bakiye pozitiftir. Tire BİTİŞİK olmalı: "PENDING -
    // 120,000" ifadesindeki tire eksi değil ayraçtır ve o kaydı elemek,
    // gerçek bir bakiyeyi görünmez yapardı (ölçüldü).
    if (/-$/.test(before)) continue;

    const amount = toAmount(token);
    if (amount == null) continue;

    // Para birimi işareti taşıyan aday öncelikli: kullanıcı orada bilerek
    // "bu bir tutar" demiş oluyor. Aksi halde en büyük sayı alınır —
    // metindeki küçük sayılar (gün, adet, parti no) bakiye olma ihtimali
    // en düşük olanlardır.
    const hasCurrency = currencyBefore.test(before) || currencyAfter.test(after);
    if (hasCurrency && !bestHasCurrency) {
      best = amount;
      bestHasCurrency = true;
    } else if (hasCurrency === bestHasCurrency && (best == null || amount > best)) {
      best = amount;
    }
  }

  return best;
}

/**
 * Değer SADECE bir tutar mı — yani içinde hiç harf yok mu?
 *
 * "Beklemede mi" kararı için gerekli. Saf bir rakam ("50.000") tanımı gereği
 * kalan bakiyedir, dolayısıyla ödeme bekliyordur. Ama metnin İÇİNDEKİ rakam
 * bunu söylemez: "ÖDENDİ 120.000" da bir tutar taşır ve o sefer ödenmiştir.
 * Karışık metinde kararı durum kelimesi verir, rakamın varlığı değil.
 */
export function isAmountOnly(status: string | null | undefined): boolean {
  const raw = (status ?? "").trim();
  if (!raw) return false;
  if (/\p{L}/u.test(raw.replace(/usd|eur|try|tl/gi, ""))) return false;
  return parsePaymentBalance(raw) != null;
}

/**
 * Durum metninin RAKAMSIZ hâli — "Pending 50.000" → "Pending".
 *
 * Tutar ayrıca ve biçimlendirilmiş olarak gösterildiği için, durum satırında
 * aynı rakamı ikinci kez basmak gürültüdür.
 *
 * Kural: ilk rakamdan öncesi alınır ve sondaki ayraçlar ("-", ":", ",")
 * atılır. Rakam metnin BAŞINDAYSA öncesi boş kalır; o durumda rakam ve para
 * birimi çıkarılıp geriye kalan söz kullanılır ("50.000 USD kaldı" → "kaldı"),
 * çünkü boş bir durum satırı basmak bilgiyi kaybetmek olurdu.
 */
export function paymentStatusLabel(status: string | null | undefined): string {
  const raw = (status ?? "").trim();
  if (!raw) return "";

  const firstDigit = raw.search(/\d/);
  if (firstDigit === -1) return raw;
  if (firstDigit > 0) {
    const head = raw.slice(0, firstDigit).replace(/[\s\-–—:;,.]+$/, "").trim();
    if (head) return head;
  }

  const rest = raw
    .replace(/\d[\d.,]*/g, " ")
    .replace(/(^|\s)(usd|eur|try|tl|\$|€|₺)(\s|$)/gi, " ")
    .replace(/[\s\-–—:;,]+/g, " ")
    .trim();
  return rest || raw;
}

/* ─────────── Yapılandırılmış ödeme bilgisi ─────────── */

/**
 * Alan ARKADA tek bir metin olarak kalır ama önde üç ayrı girdiyle yönetilir:
 * durum · kalan bakiye · evrak tarihi. Yazım biçimi:
 *
 *     Pending - $25.000.000 - 15.09.2026
 *
 * Üç karar, hepsi bilinçli:
 *
 *  • **Okuma KONUMA göre değil ŞEKLE göre.** Parçalar ayraçla bölünür, sonra
 *    her parça tanınır: durum kelimesi mi, tutar mı, tarih mi. Sebebi sahadaki
 *    veri: 2026-08-12'de 269 dolu kayıt ve 49 farklı değer ölçüldü, hiçbiri bu
 *    kalıpta değil. Konuma göre okusaydık eskiler bozulurdu; ayrıca eksik
 *    girilmiş yeni bir kayıtta ("Pending - 15.09.2026") tutar ile tarih
 *    karışırdı.
 *  • **Tutar SABİT biçimde yazılır.** Uygulama dile göre sayı biçimi
 *    değiştiriyor (bkz. lib/numberLocale.js). ERP'ye dilin biçimiyle
 *    yazsaydık, Türkçe oturumda girilen kayıt İngilizce oturumda başka
 *    okunurdu. Okuma tarafı yine iki biçimi de kabul eder (`toAmount`).
 *  • **Boş parça hiç yazılmaz.** `Pending -  - 15.09.2026` gibi boşluklu bir
 *    iskelet üretmek yerine parça atlanır; okuma şekle dayandığı için bu
 *    belirsizlik yaratmaz.
 */

export type PaymentStatusCode = "Pending" | "Completed";

export interface PaymentInfo {
  status: PaymentStatusCode | null;
  /** Kalan bakiye (pozitif) ya da yok. */
  balance: number | null;
  /** Evrak tarihi, ISO `YYYY-MM-DD`. */
  docDate: string | null;
  /**
   * Metin, bu üç alanın TEMSİL EDEMEDİĞİ içerik taşıyor mu.
   *
   * Eski serbest metinler ("%50 ÖDENDİ KALAN BEKLİYOR") üç alana sığmaz.
   * Böyle bir kaydı açıp kaydeden kullanıcı o metni yok ederdi, üstelik
   * farkında olmadan. Bayrak arayüzün uyarabilmesi için var.
   */
  legacy: boolean;
  /** Ham metin — uyarıda olduğu gibi gösterilir. */
  raw: string;
}

const SEPARATOR = " - ";
/** Ayraç: etrafında boşluk olan tire. Tarihteki ve tutardaki tireler
 *  boşluksuz olduğu için bunlara dokunmaz. */
const SPLIT_RE = /\s+-\s+/;

const STATUS_WORDS: Record<string, PaymentStatusCode> = {
  pending: "Pending",
  completed: "Completed",
};

/** `15.09.2026` — yazım biçimimiz. */
const DOC_DATE_RE = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/;

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

/** ISO `YYYY-MM-DD` → `dd.MM.yyyy`. Boşsa boş döner. */
export function formatDocDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return "";
  return `${m[3]}.${m[2]}.${m[1]}`;
}

/** Tutarı SABİT biçimde yazar: `$25.000.000` (binlik nokta, ondalık virgül). */
export function formatDocAmount(amount: number | null | undefined): string {
  if (amount == null || !Number.isFinite(amount) || amount <= 0) return "";
  const fixed = Math.round(amount * 100) / 100;
  const whole = Math.trunc(fixed);
  const cents = Math.round((fixed - whole) * 100);
  const grouped = String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return cents > 0 ? `$${grouped},${pad(cents)}` : `$${grouped}`;
}

/** Üç alanı ERP'ye yazılacak tek metne çevirir. */
export function encodePaymentStatus(info: {
  status: PaymentStatusCode | null;
  balance: number | null;
  docDate: string | null;
}): string {
  const parts: string[] = [];
  if (info.status) parts.push(info.status);
  const amount = formatDocAmount(info.balance);
  if (amount) parts.push(amount);
  const date = formatDocDate(info.docDate);
  if (date) parts.push(date);
  return parts.join(SEPARATOR);
}

/** Bir parçayı tanır. */
function classify(part: string): { kind: "status" | "date" | "amount"; value: unknown } | null {
  const t = part.trim();
  if (!t) return null;

  const word = STATUS_WORDS[t.toLowerCase()];
  if (word) return { kind: "status", value: word };

  const d = DOC_DATE_RE.exec(t);
  if (d) {
    const day = Number(d[1]);
    const month = Number(d[2]);
    const year = Number(d[3]);
    // Takvimsel geçerlilik: "32.13.2026" tarih DEĞİLDİR ve tutar olarak da
    // okunmamalı — parça sessizce düşer.
    const dt = new Date(Date.UTC(year, month - 1, day));
    if (dt.getUTCFullYear() === year && dt.getUTCMonth() === month - 1 && dt.getUTCDate() === day) {
      return { kind: "date", value: `${year}-${pad(month)}-${pad(day)}` };
    }
    return null;
  }

  const amount = parsePaymentBalance(t);
  if (amount != null) return { kind: "amount", value: amount };
  return null;
}

/**
 * ERP'deki tek metni üç alana çözer.
 *
 * Yeni biçimi de eski serbest metni de okur. Eski metinlerde durum kelimesi
 * `isPaymentPendingText` ile, tutar mevcut hoşgörülü ayrıştırıcıyla bulunur.
 */
export function decodePaymentStatus(raw: string | null | undefined): PaymentInfo {
  const text = (raw ?? "").trim();
  const empty: PaymentInfo = { status: null, balance: null, docDate: null, legacy: false, raw: text };
  if (!text) return empty;

  const parts = text.split(SPLIT_RE);
  let status: PaymentStatusCode | null = null;
  let balance: number | null = null;
  let docDate: string | null = null;
  let unmatched = 0;

  for (const part of parts) {
    const c = classify(part);
    if (!c) {
      unmatched++;
      continue;
    }
    if (c.kind === "status" && status == null) status = c.value as PaymentStatusCode;
    else if (c.kind === "date" && docDate == null) docDate = c.value as string;
    else if (c.kind === "amount" && balance == null) balance = c.value as number;
    else unmatched++;
  }

  // Hiçbir parça durum kelimesi değilse metin eski biçimdedir: durumu
  // kelimelerden, tutarı bütün metinden çıkarmayı dene. Bulunanlar
  // gösterilir ama `legacy` işareti kalkmaz — kaydetmek metni yok eder.
  if (status == null) {
    const lower = text.toLocaleLowerCase("en-US");
    // `overview.ts` `isPaymentPending` ile AYNI kök — ikisi ayrışırsa aynı
    // kayıt kartta bekliyor, formda tamamlandı görünür.
    if (/bekl|pending|waiting/.test(lower)) status = "Pending";
    else if (/ödend|odend|tamamlan|completed|paid/.test(lower)) status = "Completed";
    if (balance == null) balance = parsePaymentBalance(text);
  }

  const canonical = encodePaymentStatus({ status, balance, docDate });
  return {
    status,
    balance,
    docDate,
    // Yeniden kodlanan metin aslıyla aynı değilse, alanlara sığmayan bir şey
    // var demektir. Karşılaştırma boşluklara duyarsız yapılır.
    legacy: unmatched > 0 || canonical.replace(/\s+/g, "") !== text.replace(/\s+/g, ""),
    raw: text,
  };
}
