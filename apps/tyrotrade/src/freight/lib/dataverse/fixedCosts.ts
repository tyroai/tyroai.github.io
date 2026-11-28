/**
 * Sabit Giderler — veri katmanının ortak parçaları: rapor kapsamı (şirket, merkez), satır tipi, tarih
 * yardımcıları, şirket adları. Satırların kendisi tek yoldan, sabit gider satır tablosundan gelir
 * (`v2/fixedCostLines.ts`). Eski üç aşamalı yol (fiş başlığı, muhasebe satırı, karşı taraf tabloları)
 * yedek olarak dururdu; rollerde yalnız kullanılan tablolar kalsın diye 2026-11-18'de kaldırıldı
 * (`docs/features/sabit-giderler.md`).
 */
import type { DataverseClient } from "@/freight/lib/dataverse/client";
// Yeniden ihraç (aşağıda) modülün KENDİ kapsamına bir ad getirmez; Set'i
// kurabilmek için listeye burada da bir ad gerekiyor.
import { COMPANY_CODES, COST_CENTER_SET } from "@/freight/lib/definitions/definitionsState";

/* ─────────── Entity setleri ─────────── */

const COMPANY_SET = "mserp_companyinfocdrentities";

/* ─────────── Rapor kapsamı ─────────── */

/**
 * Raporun kapsadığı şirketler — varsayılan değil, SINIR. Liste kodda değil, TYRO'daki
 * `tyro_TradeCompany` tablosunda (`tyro_InReport`); girişte yüklenir, bu dizi yerinde dolar.
 *
 * `tyro-finance-mcp` ayarındaki `ledger_companies` ile birebir aynı liste:
 * aynı soru iki kaynakta farklı bir toplam döndürmesin diye. Ortamda 98
 * şirket var; rapor bu 25'ini kapsar.
 *
 * KİMLER: TYRO Tech ULUSLARARASI TİCARET grubu — ana şirket (dtrk), EM/FZE
 * ticaret kolları (afze, mfzc, tema), Mesopotamia ailesi (dmes, mesq, tmes,
 * vmes), Sama Almanar, Batı Afrika (gana, tgan, nova, tnga), Arasa (darg),
 * perakende (tper), Irak lojistiği (suho, hflt, hnlt), Kazakistan (kcaz, kkat,
 * kplp), Suriye (tsry), yeni masalar (tlat, sllt, pagd). Öteki iş aileleri
 * (Danem, TYRO Foods, Lidya, Yıldız, enerji/madencilik SPV'leri, holdingler)
 * bilinçli olarak DIŞARIDA.
 *
 * ⚠️ BU LİSTE `tyro-finance-mcp` İLE EŞLEŞMEK ZORUNDA. Buraya bir şirket
 * eklemek, o ayarda da eklenene kadar iki kaynağı ayrıştırır: aynı dönem
 * uygulamada bir toplam, asistanın FİŞ HAREKETLERİ cevabında başka bir
 * toplam verir. Ekleme yapan kişi ikisini birlikte günceller. 2026-08-31'de
 * tam bu oldu, hem de iki yönde: burada tnga vardı ama yeni dokuz şirket
 * yoktu, MCP'de dokuzu vardı ama tnga yoktu. Birleşim 25.
 *
 * `tnga` (TYRO TECH NIGERIA LTD) 2026-08-31'de istek üzerine eklendi.
 * Öteki dördü (sama · mfzc · tgan · gana) zaten listedeydi.
 *
 * Aynı gün yeni kurulan dokuz grup şirketi de eklendi (hflt, hnlt, kcaz, kkat,
 * kplp, suho, tema, tper, tsry) — CompanyInfo.createdDateTime ve 2026-03..08
 * sabit gider satır sayımıyla ölçülerek seçildi. Bugünkü etkisi neredeyse sıfır
 * (yalnız tema'da 7,08 USD'lik bir Travel satırı), yani geçmiş toplamlar
 * kaymıyor; kazanç, bu şirketlerin İLK gerçek fişinin rapora girmesi.
 *
 * ⚠️ Şirketi eklemek tek başına yetmez: kplp ve tsry'nin kategorili 7* satırları
 * VAR (~$40.674 ve ~$23.646) ama maliyet merkezleri `REPORT_COST_CENTERS`
 * listesinde olmadığı için rapora girmiyor — tıpkı GANA/NOVA gibi. Rapor
 * şirket × kategori × maliyet merkezi.
 */
export const REPORT_COMPANIES: readonly string[] = COMPANY_CODES;

/**
 * Raporun kapsadığı maliyet merkezleri (D02_MALIYETMERKEZI).
 *
 * Listenin KENDİSİ `costCenters.ts`'te yaşıyor ve buradan yeniden ihraç
 * ediliyor: saf veri olan o liste, bu dosyanın veri katmanını (Dataverse
 * sorguları + 208 hesaplık katalog) yanında taşımadan okunabilsin diye
 * (profil sayfası "1 / 36 maliyet merkezi" için yalnızca sayıyı istiyor).
 * Set aynı listeden türetilmeye devam ediyor — ikisi ayrı yazılmaz.
 */
export { REPORT_COST_CENTER_LIST } from "@/freight/lib/dataverse/costCenters";
export type { CostCenter } from "@/freight/lib/dataverse/costCenters";

export const REPORT_COST_CENTERS: ReadonlySet<string> = COST_CENTER_SET;

/* Virman / yansıtma kuralı ve istisnaları `transactionTextRule.ts`te. */
export { isExcludedTransactionText } from "@/freight/lib/dataverse/transactionTextRule";

/* ─────────── Satır tipi ─────────── */

/**
 * Tarih süzgecinin neye baktığı.
 *
 * `invoice` (varsayılan): fişin belge tarihi — raporun ve PBI'ın kuralı.
 * `created`: fişin D365'e KAYDEDİLDİĞİ an (`mserp_createdon`). "Bu ay ne
 * girildi" sorusunun cevabı bu; geç kaydedilen bir Temmuz faturası fatura
 * temelinde Temmuz'da, oluşturulma temelinde Ağustos'ta görünür.
 *
 * ⚠️ Süzgeç SUNUCUDA çalışır (fiş başlığı sorgusu), istemcide değil:
 * satırlar başlık kümesinden türetiliyor, yani temel değişince ÇEKİLEN
 * kayıt kümesi de değişir — bu bir görünüm ayarı değil, ayrı bir sorgudur.
 */
export type DateBasis = "invoice" | "created";

export interface FixedCostRow {
  /** Fiş şirketi — kod (ör. "DTRK"). */
  companyCode: string;
  /** CompanyInfo.NameAlias — raporun "Şirket Adı" kolonu. */
  companyName: string;
  account: string;
  category: string;
  accountName: string;
  /** SubledgerVoucher — "Fiş". */
  voucher: string;
  /** GJAE.Text — "Hareket Metni". */
  description: string;
  /** "Fatura Tar." — DocumentDate, boşsa AccountingDate (yyyy-MM-dd). */
  invoiceDate: string;
  /** "Oluş. Tar." — createdOn (yyyy-MM-dd). */
  createdDate: string;
  /** "Tarih Farkı" — oluşturma ile fatura tarihi arasındaki gün sayısı. */
  dayDiff: number;
  /** "Oluşturan" — fişi kaydeden kullanıcı. */
  createdBy: string;
  /** D02_MALIYETMERKEZI — "Maliyet Merkezi". */
  costCenter: string;
  /** "Cari Adı" — fişin karşı satırındaki cariden çözülür. */
  party: string;
  /** ReportingCurrencyAmount — "Tutar (RPB)", USD. */
  amountUsd: number;
}

export interface FixedCostsResult {
  rows: FixedCostRow[];
  /**
   * Dönemde TARANAN fiş sayısı — kapsamdaki şirketlerin o dönemdeki tüm
   * fişleri. Rapora giren fiş sayısı DEĞİL (bunun yanında o rakam çok
   * küçüktür: Temmuz 2026'da 9.021 tarandı, 156 hareket kaldı). Yalnızca
   * durum satırında "ne kadar tarandı" teşhisi olarak gösterilir.
   */
  scannedVouchers: number;
  fetchedAt: number;
}

/* ─────────── OData yardımcıları ─────────── */

/**
 * `In(...)` listesi — uzun kimlik listeleri için.
 *
 * Neden `or` zinciri değil: Dataverse iç içe süzgeç derinliğini 50'de kesiyor,
 * 50 değerlik bir `or` zinciri "structure is too deep" ile düşüyor (ölçüldü;
 * 48 geçiyor, 50 geçmiyor). Sayısal alanlarda bile değerler TIRNAKLI
 * gönderilmeli, aksi halde "Cannot convert the literal to Edm.String" döner.
 *
 * ⚠️ Fiş başlığı sorgusunda KULLANILMAZ — bkz. `companyFilter`.
 */
export function inFilter(field: string, values: readonly (string | number)[]): string {
  const list = values.map((v) => `'${String(v).replace(/'/g, "''")}'`).join(",");
  return `Microsoft.Dynamics.CRM.In(PropertyName='${field}',PropertyValues=[${list}])`;
}

/* ─────────── Tarih yardımcıları ─────────── */

/** `Date` → `yyyy-MM-dd`, YEREL saatle (toISOString UTC'ye kaydırıp ayın
 *  ilk gününü bir önceki aya düşürebilir). */
export function toIsoDate(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/**
 * Defterdeki en eski fiş — tarih filtresinin alt sınırı.
 *
 * Ölçüldü (2026-08-12): rapor kapsamındaki (o gün 15) şirkette en eski kayıt
 * 2021-12-31 tarihli 6.823 adet AFZE devir fişi; öncesinde hiçbir fiş yok.
 * Sınır olmadan kullanıcı 2019'u seçebiliyordu ve bu, boş dönen ~25 aylık
 * dilim için boşuna sorgu demekti.
 */
export const DATA_START = "2021-12-31";

/** Seçimi verinin gerçekten var olduğu aralığa çeker: geçmişte ilk fişten,
 *  gelecekte bugünden öteye gidilmez. Tarih kutularındaki `min`/`max` bunu
 *  zaten engelliyor; burası elle yazılan/eski kaydedilmiş değerlere karşı. */
export function clampRange(
  from: string,
  to: string,
  /**
   * Üst sınır — VARSAYILAN BUGÜN. Yalnız Bütçe sekmesi ileri bir tarih
   * geçer: plan gelecek ayları da taşıyor ve tek bir süzülmüş okuma
   * olduğu için maliyeti yok. Gerçekleşen tarafta gelecek ay fiş
   * ÜRETMEZ; orada sınırın açılması ay ay boş tarama demek olurdu.
   */
  maxIso: string = toIsoDate(new Date()),
): { from: string; to: string } {
  return {
    from: from < DATA_START ? DATA_START : from > maxIso ? maxIso : from,
    to: to > maxIso ? maxIso : to < DATA_START ? DATA_START : to,
  };
}

/** Gelecek ayın ilk ve son günü — Bütçe sekmesinin "Gelecek ay" kısayolu. */
export function nextMonthRange(now: Date = new Date()): { from: string; to: string } {
  const y = now.getFullYear();
  const m = now.getMonth();
  return {
    from: toIsoDate(new Date(y, m + 1, 1)),
    to: toIsoDate(new Date(y, m + 2, 0)),
  };
}

/** İleri tarihe izin verilen sekmelerdeki üst sınır: gelecek ayın sonu.
 *  Sınırsız gelecek, takvimi anlamsız bir sonsuzluğa açardı. */
export function futureMaxIso(now: Date = new Date()): string {
  return nextMonthRange(now).to;
}

/** Varsayılan dönem: içinde bulunulan ayın 1'i → bugün. */
export function currentMonthRange(now: Date = new Date()): { from: string; to: string } {
  return {
    from: toIsoDate(new Date(now.getFullYear(), now.getMonth(), 1)),
    to: toIsoDate(now),
  };
}

/** Aralığı takvim aylarına böler. Her dilim kendi fiş RecId aralığını
 *  kullanır; böylece bir yıl seçildiğinde tek bir devasa tarama yerine 12
 *  küçük tarama yapılır (ve ilerleme gösterilebilir). */
export function monthSlices(rawFrom: string, rawTo: string): Array<{ from: string; to: string }> {
  const { from, to } = clampRange(rawFrom, rawTo);
  if (from > to) return [];
  const start = new Date(`${from}T00:00:00`);
  const end = new Date(`${to}T00:00:00`);
  const out: Array<{ from: string; to: string }> = [];
  let cursor = new Date(start.getFullYear(), start.getMonth(), 1);
  while (cursor <= end) {
    const monthEnd = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0);
    out.push({
      from: toIsoDate(cursor > start ? cursor : start),
      to: toIsoDate(monthEnd < end ? monthEnd : end),
    });
    cursor = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1);
  }
  return out;
}

export function dayDiff(fromIso: string, toIso: string): number {
  if (!fromIso || !toIso) return 0;
  const a = Date.parse(`${fromIso}T00:00:00Z`);
  const b = Date.parse(`${toIso}T00:00:00Z`);
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  return Math.round((b - a) / 86_400_000);
}

/* ─────────── Referans veri (süreç ömrü boyunca önbellek) ─────────── */

let companyNamesPromise: Promise<Map<string, string>> | null = null;

/** Şirket kodu (BÜYÜK) → CompanyInfo.NameAlias. Master veri; oturum
 *  boyunca bir kez okunur. */
export function loadCompanyNames(client: DataverseClient): Promise<Map<string, string>> {
  if (!companyNamesPromise) {
    companyNamesPromise = client
      .listAll<{ mserp_dataarea?: string; mserp_namealias?: string; mserp_name?: string }>(
        COMPANY_SET,
        { $select: "mserp_dataarea,mserp_namealias,mserp_name" }
      )
      .then((res) => {
        const map = new Map<string, string>();
        for (const r of res.value) {
          const code = (r.mserp_dataarea ?? "").toUpperCase();
          if (code) map.set(code, r.mserp_namealias || r.mserp_name || code);
        }
        return map;
      })
      .catch((err) => {
        // Şirket adı kozmetik — çözülemezse kod gösterilir, rapor durmaz.
        companyNamesPromise = null;
        throw err;
      });
  }
  return companyNamesPromise;
}

/* ─────────── Ana çekim ─────────── */

export interface FetchProgress {
  /** 0–1 arası kaba ilerleme. */
  ratio: number;
  /** O ana kadar toplanan rapor satırı sayısı. */
  rows: number;
  /** Pipeline'ın hangi adımında olduğumuz — yükleme ekranı bunu anlatır. */
  phase: "scan" | "parties" | "finalize";
  /** Biten ay dilimi sayısı. */
  slicesDone: number;
  /** Toplam ay dilimi — ilk ağ turu atılmadan bilinir. */
  sliceCount: number;
  /** O ana kadar taranan fiş başlığı sayısı. */
  scannedVouchers: number;
}

/**
 * Verilen dönemin fiş hareketlerini getirir.
 *
 * @param from  yyyy-MM-dd (dahil)
 * @param to    yyyy-MM-dd (dahil)
 */
