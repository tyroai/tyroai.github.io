import type { DataverseClient } from "./client";
import {
  runWithConcurrency,
  MAX_CONCURRENT_CHUNKS,
} from "./refreshAll";

/**
 * 🔒 READ-ONLY — "Gemi Demurajları" kartının veri kaynağı.
 *
 * Sefer Takibi'ndeki Realized Expense Line zincirinin demuraja indirgenmiş
 * hâli: gerçekleşen gider satırlarından demuraj olanları toplar, YANSITMALARI
 * eler ve proje (sefer) başına USD döndürür.
 *
 * ── DEMURAJ NASIL TANINIR: KOD, METİN DEĞİL ────────────────────────────
 *
 * Demuraj ERP'de TEK bir adla yazılmıyor. Ölçüldü (2026-09-16, canlı,
 * `mserp_tryaiexpenselineentities` tamamı): açıklama alanında ÜÇ ayrı yazım
 * geçiyor ve 136 + 10 farklı serbest metin hâlinde dağılıyor —
 *
 *   DEMURRAGE   "Demurrage - Barge", "Demurrage - vessel", "LOAD PORT
 *               DEMURRAGE", "İTHALAT BULK - TAHLİYE LİMANI DEMURRAGE GİDERİ"
 *   DEMURAJ     "İTHALAT KONTEYNER - YURTDIŞI DEMURAJ ÜCRETİ", "DEMURAJ İADE"
 *   DEMORAJ     "İHRACAT BULK - YURTDIŞI DEMORAJ", "MV MANTA ASLI- DEMORAJ"
 *
 * Yani metinden eşleştirme mecburi görünüyordu. Ölçüm başka bir şey
 * gösterdi: bu satırların oturduğu GİDER KODLARININ neredeyse tamamı
 * demuraja ADANMIŞ. Aşağıdaki 19 kodun her birinde o kodun TÜM satırlarının
 * %95'inden fazlası demuraj (19'unun 18'i tam %100); birlikte demuraj
 * yazan satırların %92'sini kapsıyorlar.
 *
 * ⚠️ **KOD NEREYE BAKILACAĞINI, METİN NE SAYILACAĞINI SÖYLER** (2026-09-16,
 * istek üzerine). Bir tur kural yalnız KODA bağlıydı — gerekçesi "yarın biri
 * 'DEMURRAJ' yazsa da satır aynı hesaba düşer" idi. Sahada ters tarafı
 * ısırdı: adanmış hesaplarda da demurajla İLGİSİZ satırlar var ve onlar
 * sessizce toplama giriyordu. Kullanıcının kararı net: *"eğer metinde
 * demuraj, demurrage, demoraj gibi kelimeler yoksa zaten getirme."*
 *
 * Bugünkü kural TEK ve her hesapta aynı:
 *
 *   1. satır aşağıdaki hesaplardan birinde olacak (sunucu süzgeci),
 *   2. açıklamasında DEMURRAGE / DEMURAJ / DEMORAJ geçecek,
 *   3. yansıtma OLMAYACAK (metinde REFLECTION/YANSITMA yok, hesap tipi
 *      Customer değil).
 *
 * ⚠️ **BEDELİ YAZILI**: yeni bir yazım (ör. "SÜRASTARYA") ya da listedeki
 * hesapların dışına yazılmış bir demuraj GÖRÜNMEZ. Kodlar bu adlandırma
 * araştırmasından TÜRETİLDİ; yeni bir demuraj hesabı açılırsa BURAYA
 * EKLENMELİDİR (aynı sözleşme `expenseAccounts.ts`te de var).
 *
 * ⚠️ **AMA KODUN TEK BAŞINA YETMEDİĞİ İKİ HESAP VAR** (2026-09-16, sahada
 * bildirildi). İlk turda `720089` (MASRAF YANSITMA) ve `720088` (DEMURAJ
 * YANSITMA FAT.) toptan dışarıdaydı — "zaten yansıtma, elenecekti" diye.
 * Ölçüm bunu yanlışladı: `PRJ000002695`in demurajının TAMAMI `720089`da ve
 * o hesabın 14 kaydı üç ayrı şey taşıyor — gerçek gider (+78.065 Vendor
 * "LOADPORT DEMURRAGE"), yansıtma (−99.000 "...REFLECTION FEE") ve demurajla
 * ilgisiz satırlar (fiyat farkı, komisyon tahakkuku). Hesabı toptan almak da
 * toptan atmak da yanlış.
 *
 * Çare DAR bir istisna: bu İKİ hesapta (`DEMURRAGE_SHARED_EXPENSE_IDS`)
 * satır ancak AÇIKLAMASI demuraj diyorsa sayılır (`DEMURRAGE_TEXT`), ve
 * yansıtma elemesi aynen üstüne uygulanır. **Adanmış 19 kodda metne HİÇ
 * bakılmaz** — yukarıdaki gerekçe orada aynen geçerli.
 *
 * ⚠️ **DESPATCH / DİSPEÇ DAHİL DEĞİL.** Aynı taramada çıktılar (129 + 37
 * satır) ama demurajın TERSİdir: geminin erken boşaltılmasından doğan
 * ALACAK. Demuraj kartında göstermek, gideri gelirle toplamak olurdu.
 *
 * ⚠️ **DEMURAJ GELİRİ DE DAHİL DEĞİL** (`720092`, "DEMORAJ / DEMURRAGE
 * GELİRLERİ"). %100 adanmış bir kod ama gider değil gelir.
 *
 * ── YANSITMA ELEMESİ: ÜÇ İŞARET, ÜÇÜ DE GEREKLİ ────────────────────────
 *
 * Yansıtma = masrafın karşı tarafa fatura edilmesi. Kart GERÇEKLEŞEN GİDERİ
 * gösterdiği için bunlar dışarıda kalır. Ölçüldü (3.408 demuraj satırı,
 * hesap tipi başlıktan okunarak) — üç işaret ÇAKIŞIYOR ama hiçbiri tek
 * başına yetmiyor:
 *
 *   hesap tipi Customer    yalnız o yakalıyor:  10 satır
 *   hesap 720088/720089    yalnız o yakalıyor: 176 satır
 *   metinde REFLECTION     yalnız o yakalıyor:   4 satır
 *   ────────────────────────────────────────────────────
 *   herhangi biri          toplam 256 satır elendi
 *
 * ⚠️ **"YANSITMALAR EKSİ TUTARLIDIR" YANLIŞTIR — ÖLÇÜLDÜ.** Sahada böyle
 * varsayılmıştı; canlı veri tam tersini söylüyor: 72 Customer satırının
 * 72'si de ARTI, eksi tutarlı 72 satırın ise hepsi GERÇEK GİDER. İki
 * sayının da 72 çıkması tesadüf. İşarete göre elemek tam tersini yapardı —
 * 72 gerçek gideri atıp 72 yansıtmanın hepsini tutardı.
 *
 * Eksi işaret uygulamada ancak `useProjectExpenseLines` / `actualExpenseRollup`
 * hesap tipine göre işaret ATADIKTAN SONRA ortaya çıkıyor; ham satırda yok.
 *
 * ── PROJE BAĞI: ÜÇ KADEMELİ ────────────────────────────────────────────
 *
 * Gider satırının proje bağı tek bir alanda DEĞİL. Ölçüldü:
 *
 *   1. `mserp_projectnum` (satırda, 2026-06'da eklendi)     %30
 *   2. + dağıtım satırının `mserp_etgtryprojid`'si           %61
 *   3. + dağıtımın `mserp_inventdimid` → `inventdimension2`  %99
 *
 * Yalnız (1) ile yetinmek demurajın üçte ikisini kaybettirirdi — gemi/bulk
 * satırlarında bile kapsam %47'de kalıyordu. (2) ve (3) `useProjectExpenseLines`
 * zincirinin TERSİ yönde kullanılmış hâli: oradaki zincir projeden satıra
 * gider, burada satırdan projeye gelinir, çünkü kart tek bir proje değil
 * hepsini birden soruyor.
 *
 * ── PARA BİRİMİ ────────────────────────────────────────────────────────
 *
 * Satırın tutarı kendi para biriminde. USD'ye çevirme başlığın
 * `mserp_exchratesecond`'ı ile ve ÷100 ile yapılır — `useProjectExpenseLines`
 * ile birebir aynı hesap. Ölçüldü: 3.129 satırın 249'u USD dışı (EUR, CAD,
 * TRY, IQD, RON, RUB).
 *
 * ── MALİYET: ÜÇ TURDA İNDİ ─────────────────────────────────────────────
 *
 * Ölçüldü (canlı, uçtan uca): 3.096/3.129 satır projeye bağlandı,
 * 329 proje / 75,7M USD.
 *
 * **Tur 1 — sıralı istekler (ilk sürüm, ~150 sn).** Her parça bir öncekini
 * bekliyordu; tek parça isteği ~1,0 sn, yani süre hemen hemen
 * "istek sayısı × 1 sn"di.
 *
 * **Tur 2 — paralel havuz (~30 sn).** Bağımsız iki büyük sorgu (satırlar +
 * dağıtım) aynı anda gider; 96 parça isteği TEK havuzda,
 * `MAX_CONCURRENT_CHUNKS` (6) eşzamanlılıkla. Ölçüldü: 64 başlık isteği seri
 * hâlde ~100 sn, havuzla 15 sn; 429 sayısı 0.
 *
 * **Tur 3 — İSTEĞİN KENDİSİ AZALDI (bugün).** Havuz doluydu ama havuza
 * giren iş gereğinden büyüktü. Üç kaynağı vardı, üçü de kapandı:
 *
 *   1. **Parça boyu 40 idi ve sebebi `or` zincirinin derinlik tavanıydı.**
 *      `Microsoft.Dynamics.CRM.In(...)` bu dört entity'de ÇALIŞIYOR
 *      (`actualExpenseRollup` sahada kullanıyor) ve bir zincir olmadığı için
 *      derinlik tavanı ona işlemiyor — sınır yalnız adresin boyu. Parçalama
 *      artık URL bütçesine göre (`FILTER_BUDGET`): 2.541 fiş 64 istek yerine
 *      ~17 istekte iniyor.
 *   2. **Başlıklar TÜM satırlar için isteniyordu.** Bugün başlık sorgusu
 *      aynı zamanda DÖNEM KAPISI: tarih süzgeci sunucuda ve dönem dışı fiş
 *      hiç dönmüyor.
 *   3. **Boyut çözümü de gereğinden genişti.** Dağıtım ve boyut artık
 *      yalnız DÖNEMDEN GEÇEN ve projesi satırda YAZMAYAN fişler için
 *      isteniyor — kapsam daraldıkça iş de daralıyor.
 *
 * ⚠️ Eşzamanlılık `refreshAll`ın ÖLÇÜLMÜŞ tavanıdır (6) ve yükseltilmemeli:
 * oradaki yorum hard fan-out'un 429 + geri çekilme zinciri ürettiğini
 * yazıyor. Aynı sebeple boyut ve başlık aşamaları AYRI havuzlarda değil TEK
 * havuzda koşuyor — ikisini ayrı çalıştırmak fiilî eşzamanlılığı 12 yapardı.
 *
 * ⚠️ **HIZ İÇİN SEÇİLEN YOL "DAHA ÇOK PARALEL" DEĞİL "DAHA AZ İŞ".** Tavanı
 * yükseltmek en kolay hamleydi ve bilinçli olarak yapılmadı — 429 zincirine
 * girerse kazanç eksiye döner.
 *
 * Kart yine de HER AÇILIŞTA çekmez: sonuç önbelleğe yazılır ve
 * `useVesselDemurrage` bayatlayana kadar oradan okur
 * (`useActualExpenseRollup`'ın deseni).
 */

/** F&O `mserp_accounttype` — Customer = yansıtma fişi. */
const ACCOUNT_TYPE_CUSTOMER = 200000001;

/**
 * Demuraja ADANMIŞ gider kodları — her biri ölçülerek seçildi (o kodun tüm
 * satırlarının ≥%95'i demuraj). Yanlarında ölçüm anındaki satır sayısı ve
 * örnek açıklama var ki liste yenilenirken neye bakılacağı belli olsun.
 *
 * Anlık görüntü: 2026-09-16.
 */
export const DEMURRAGE_EXPENSE_IDS: readonly string[] = [
  "C700", //     776  Demurrage - Barge
  "C704", //     561  Demurrage - Rail
  "732009", //   447  İTHALAT KONTEYNER - YURTİÇİ DEMURAJ ÜCRETİ
  "732004", //   408  İTHALAT KONTEYNER - YURTDIŞI DEMURAJ ÜCRETİ
  "C701", //     169  Demurrage - container
  "C702", //     143  Demurrage - container - detention
  "721001", //   116  İHRACAT BULK - YURTDIŞI DEMORAJ
  "723024", //   115  İHRACAT KONTEYNER - YURTDIŞI DEMURAJ ÜCRETİ
  "70IQ1204", //  85  DEMURRAGE
  "730034", //    81  İTHALAT BULK - YURTDISI DEMORAJ
  "721032", //    59  İHRACAT BULK - YURTICI DEMORAJ
  "730040", //    47  İTHALAT BULK - YURT ICI DEMORAJ
  "720242", //    40  İHRACAT BULK - YURTDIŞI DEMORAJ
  "723005", //    35  İHRACAT KONTEYNER - YURTİÇİ DEMURAJ ÜCRETİ
  "71IQ1530", //  15  LOAD PORT DEMURRAGE
  "720253", //    12  İTHALAT BULK - YURTDIŞI DEMORAJ
  "C705", //      10  Demurrage - vessel
  "C703", //       8  Demurrage - extending free days
  "C70082", //     1  Demurrage - railcar
] as const;

/**
 * Demuraja ADANMAMIŞ ama demuraj satırı TAŞIYAN paylaşık hesaplar.
 * Buradaki bir satır ancak AÇIKLAMASI demuraj diyorsa sayılır.
 *
 *   720089  MASRAF YANSITMA
 *   720088  DEMURAJ YANSITMA FAT.
 *
 * ⚠️ **BİR TUR TÜMÜYLE DIŞARIDAYDILAR VE GERÇEK BİR GİDERİ KAÇIRDILAR**
 * (2026-09-16, sahada bildirildi: *"2695'te 78 bin civarı loadport
 * demurrage var, Sefer Takibi'nde görüyorum ama demuraj kartına
 * gelmiyor"*). Ölçüldü (kullanıcının ekran görüntüsü, PRJ000002695): o
 * projenin demurajının TAMAMI `720089`da duruyor ve 14 kaydın içinde hem
 * gerçek gider hem yansıtma hem de demurajla İLGİSİZ satırlar var:
 *
 *   MV. NAB BULKER LOADPORT DEMURRAGE          +78.065  Vendor  → GİDER
 *   ...DEMURRAGE REFLECTION FEE                −99.000  Vendor  → yansıtma
 *   MV NAB ULKER PRICE DIFFERENCE             −126.790  Vendor  → ilgisiz
 *   INCOME ACCRUAL ... COMMISSION             −316.973  Genel   → ilgisiz
 *
 * Yani hesabı TOPTAN almak da TOPTAN atmak da yanlış: biri üç ilgisiz
 * satırı içeri alır, öteki gerçek bir demurajı kaybeder. Ayrım ancak
 * METİNDEN yapılabiliyor ve bu, dosyanın "kural KODA bağlı" ilkesinin
 * BİLİNÇLİ ve DAR istisnasıdır — yalnız bu iki hesapta, yalnız demuraj
 * yazımlarında. Adanmış 19 kodda metne hiç bakılmaz.
 */
export const DEMURRAGE_SHARED_EXPENSE_IDS: readonly string[] = [
  "720089",
  "720088",
] as const;

/**
 * Hiç alınmayan hesap. `720092` DEMORAJ/DEMURRAGE GELİRLERİ — %100 adanmış
 * ama GİDER değil GELİR; kart gideri konuşuyor.
 */
export const DEMURRAGE_EXCLUDED_EXPENSE_IDS: readonly string[] = [
  "720092",
] as const;

/** Açıklamada yansıtmayı ele veren kökler (tr + en). */
const REFLECTION_TEXT = /REFLECTION|YANSITMA/;

/** Denetim betiği de aynısını okur. */
export const REFLECTION_TEXT_PATTERN = REFLECTION_TEXT;

/**
 * Demuraj metni — TAM KELİME DEĞİL, **KÖK** (2026-09-16, istek üzerine:
 * *"başka kelimelerde olabilir, yanlış da yazılmış olabilir"*).
 *
 * Ölçülen üç yazım (DEMURRAGE · DEMURAJ · DEMORAJ) iki köke iniyor ve kök
 * hem YANLIŞ YAZIMI hem TÜRKÇE EKİ kendiliğinden yakalıyor:
 *
 *   DEMUR → DEMURRAGE · DEMURAJ · DEMURRAJ · DEMURAJI · DEMURRAGE'İ
 *   DEMOR → DEMORAJ · DEMORAJI
 *
 * Üç tam kelime yazmak, dördüncü yazımı sessizce kaybetmek demekti; kök
 * o sınıfın tamamını kapsıyor. Yanlış pozitif riski ölçüldü ve düşük:
 * "demir"de `u` yok, `DESPATCH` hiçbir köke uymuyor.
 *
 * ⚠️ **KÖKÜN YAKALAYAMAYACAĞI TEK ŞEY BAŞKA BİR KELİMEDİR** (ör.
 * "SÜRASTARYA"). Onu ancak veriye bakarak bilebiliriz — `demurrageAudit.ts`
 * tam bu soruyu cevaplamak için var.
 *
 * ⚠️ `DESPATCH` / `DİSPEÇ` BU KALIBA UYMAZ ve uymamalı: demurajın TERSİ,
 * erken tahliyeden doğan bir ALACAK. Kapı artık onu adanmış hesaplarda da
 * eliyor — eskiden orada metne bakılmadığı için içeri giriyordu.
 */
const DEMURRAGE_TEXT = /DEMUR|DEMOR/;

/** Denetim betiği aynı kökü kullanır — iki yerde iki kalıp, iki farklı
 *  "demuraj" tanımı demekti. */
export const DEMURRAGE_TEXT_PATTERN = DEMURRAGE_TEXT;

/** Aynı kökler, sunucu süzgeci ve denetim için DİZİ hâlinde. Kalıptan
 *  türetilemez (regex'ten güvenilir kelime çıkarılamaz), o yüzden elle
 *  yazılı ve `DEMURRAGE_TEXT` ile BİRLİKTE değişir. */
export const DEMURRAGE_TEXT_ROOTS = ["DEMUR", "DEMOR"] as const;

/** Bir seferin (projenin) demuraj toplamı. */
export interface DemurrageProjectRow {
  /** Proje numarası — projeler önbelleğine katılma anahtarı. */
  projectNo: string;
  /** Yansıtma elenmiş demuraj gideri, USD. */
  totalUsd: number;
  /** Toplama giren gider satırı sayısı. */
  lineCount: number;
  /** En yeni demuraj hareketinin tarihi (ISO) — yoksa null. */
  latestDate: string | null;
  /**
   * Toplamın FİŞ başına kırılımı (iade eksi, USD). Gemi planı notundaki
   * tahmini demurajı faturayla eşleştirmek için (`useVesselDemurrage` →
   * `composeDemurrage`): not bir fişe ya da fişlerin toplamına eşitse
   * "faturalanmış" sayılır ve ikinci kez eklenmez.
   */
  invoices: { usd: number; date: string | null }[];
}

/* ─────────── Entity setleri ─────────── */
const EXPENSE_ENTITY = "mserp_tryaiexpenselineentities";
const EXPENSE_TABLE_ENTITY = "mserp_tryaiexpensetableentities";
const DIST_ENTITY = "mserp_tryaifrtexpenselinedistlineentities";
const INVENTDIMB_ENTITY = "mserp_inventdimbientities";

/**
 * Anahtar listesi süzgecinin URL bütçesi (karakter).
 *
 * ⚠️ **PARÇA SAYISI DEĞİL, URL UZUNLUĞU SINIRDIR.** Eski sürüm sabit 40
 * anahtarla parçalıyordu, çünkü `or` zincirinin derinlik tavanı 100 terimde
 * 400 döndürüyor. `In()` bir zincir DEĞİL, tek bir fonksiyon çağrısı — orada
 * tavanı koyan şey yalnızca adresin boyu. `refreshAll`ın kendi yorumu
 * "~2,5 KB per call" diyor; aynı bütçe burada da kullanılıyor.
 *
 * Sonuç: 13 karakterlik bir `expensenum` için parça başına ~150 anahtar,
 * yani 2.541 fiş 64 istek yerine ~17 istekte iniyor.
 */
const FILTER_BUDGET = 2500;

/** `In()` reddedilirse düşülen `or` zincirinin tavanı (ölçülmüş: 100'de 400). */
const OR_CHUNK = 40;

function str(r: Record<string, unknown>, k: string): string {
  const v = r[k];
  return typeof v === "string" ? v.trim() : v == null ? "" : String(v).trim();
}

function quote(v: string): string {
  return v.replace(/'/g, "''");
}

function orFilter(field: string, values: string[]): string {
  return values.map((v) => `${field} eq '${quote(v)}'`).join(" or ");
}

function inFilter(field: string, values: string[]): string {
  return `Microsoft.Dynamics.CRM.In(PropertyName='${field}',PropertyValues=[${values
    .map((v) => `'${quote(v)}'`)
    .join(",")}])`;
}

/** Yalnız ADANMIŞ hesaplar — bu kodların satırlarının ≥%95'i zaten demuraj,
 *  yani sunucudan tamamını istemek israf değil. Paylaşık hesaplar metinle
 *  daraltılıp bunun yanına eklenir (`lineCodeFilter`). */
function dedicatedCodeFilter(): string {
  return orFilter("mserp_expenseid", [...DEMURRAGE_EXPENSE_IDS]);
}

/**
 * Satır sorgusunun süzgeci: adanmış hesapların TAMAMI + paylaşık
 * hesapların yalnız METNİ DEMURAJ DİYEN satırları.
 *
 * ⚠️ **PAYLAŞIK HESABIN METİN SÜZGECİ SUNUCUDA OLMAK ZORUNDA — ÖLÇÜLMÜŞ
 * YAVAŞLIK.** `720089` (MASRAF YANSITMA) grup genelinde kullanılan bir
 * hesap ve demurajla ilgisiz binlerce satır taşıyor. Onları çekip
 * istemcide elemek, en büyük sayfanın tamamını ağdan geçirmek demekti —
 * sahada "kart yavaşladı" diye bildirildi. Kapı artık sorguda.
 *
 * ⚠️ **`contains` BURADA GÜVENLİ: ı/i TUZAĞI YOK.** `fixedCosts.ts`te
 * ölçüldü — Dataverse'ün `contains`i büyük/küçük harfe duyarsız ama
 * noktalı/noktasız I'yı BİRLEŞTİRMEZ. Demuraj köklerinin (`DEMUR`,
 * `DEMOR`) hiçbir harfi o çiftte değil, yani tek süzgeç her yazımı
 * yakalıyor. (Yansıtma elemesi hâlâ İSTEMCİDE: "yansıtma"/"YANSITMA"
 * tam da o tuzağa giriyor.)
 */
function lineCodeFilter(): string {
  const shared = orFilter("mserp_expenseid", [
    ...DEMURRAGE_SHARED_EXPENSE_IDS,
  ]);
  const text = DEMURRAGE_TEXT_ROOTS.map(
    (t) => `contains(mserp_description,'${t}')`
  ).join(" or ");
  return `(${dedicatedCodeFilter()}) or ((${shared}) and (${text}))`;
}

/**
 * Bir gider satırı demuraj sayılır mı?
 *
 * ⚠️ **KURAL METİNDİR, HESAP DEĞİL** (2026-09-16, istek üzerine: *"sadece
 * yansıtma olmayan düz demuraj gideri getireceğiz; eğer metinde demuraj,
 * demurrage, demoraj gibi kelimeler yoksa zaten getirme"*). Kapı ADANMIŞ
 * kodlarda da uygulanır — eskiden orada metne hiç bakılmıyordu ve o
 * hesaplardaki demurajla ilgisiz satırlar (ölçülen ≤%5) sessizce toplama
 * giriyordu.
 *
 * ⚠️ **HESAP LİSTELERİ ARTIK "NEREYE BAKILACAĞI", "NE SAYILACAĞI" DEĞİL.**
 * Sunucuya giden süzgeç hâlâ kodla kuruluyor, çünkü metne göre süzmek
 * gider tablosunun TAMAMINI taratmak demek — dakikalara mal olurdu.
 * ⚠️ **BUNUN BİLİNEN BEDELİ**: listedeki hesapların DIŞINDA kalan bir
 * demuraj satırı, metni ne derse desin GÖRÜNMEZ. Yeni bir hesapta demuraj
 * görülürse `DEMURRAGE_SHARED_EXPENSE_IDS`e eklenmelidir.
 *
 * ⚠️ **KAPI FETCH'TEN HEMEN SONRA UYGULANIR.** Paylaşık hesaplar (özellikle
 * `720089` MASRAF YANSITMA) demurajla ilgisiz binlerce satır taşıyor; onları
 * erken elemezsek boyut ve başlık aşamaları o satırlar için de istek atardı
 * — yani hız turunda kapatılan israfın aynısı geri gelirdi.
 */
function isDemurrageLine(r: Record<string, unknown>): boolean {
  const code = str(r, "mserp_expenseid");
  if (DEMURRAGE_EXCLUDED_EXPENSE_IDS.includes(code)) return false;
  if (
    !DEMURRAGE_EXPENSE_IDS.includes(code) &&
    !DEMURRAGE_SHARED_EXPENSE_IDS.includes(code)
  ) {
    return false;
  }
  const text = str(r, "mserp_description").toUpperCase();
  // Yansıtma metni ÖNCE elenir: "…DEMURRAGE REFLECTION FEE" iki kalıba da
  // uyuyor ve sırası yanlış olsaydı gider sayılırdı.
  if (REFLECTION_TEXT.test(text)) return false;
  return DEMURRAGE_TEXT.test(text);
}

/**
 * Anahtarları URL bütçesine göre parçalar. Sabit bir sayı yerine gerçek
 * uzunluk sayılır: `inventdimid` ile `expensenum` farklı boyda ve ikisini
 * aynı sayıyla parçalamak birinde adresi şişirir, ötekinde isteği israf eder.
 */
function chunkByBudget(keys: string[]): string[][] {
  const out: string[][] = [];
  let cur: string[] = [];
  let len = 0;
  for (const k of keys) {
    const cost = k.length + 4; // 'x',
    if (cur.length > 0 && len + cost > FILTER_BUDGET) {
      out.push(cur);
      cur = [];
      len = 0;
    }
    cur.push(k);
    len += cost;
  }
  if (cur.length > 0) out.push(cur);
  return out;
}

/**
 * `In()` desteklenmiyorsa bir kez öğrenilir ve kalan parçalar doğrudan `or`
 * yoluna gider. Modül düzeyinde: aynı oturumda ikinci bir demuraj hesabı
 * aynı dersi yeniden ödemesin.
 *
 * ⚠️ Bugün DESTEKLENİYOR — `actualExpenseRollup` bu DÖRT entity'nin
 * dördünde de (`mserp_expensenum`, `mserp_inventdimid`,
 * `mserp_inventdimension2`) `Microsoft.Dynamics.CRM.In(...)` kullanıyor ve
 * sahada koşuyor. Bu dosyanın eski yorumundaki "In() bu entity'lerde YOK"
 * ölçümü yanlıştı. Yedek yol yine de duruyor: F&O sanal entity'lerinde
 * desteklenen süzgeç kümesi sürüm sürüm değişebiliyor ve bu kartın tek
 * başına düşmesi kabul edilemez.
 */
let inFilterSupported = true;

/** Süzgecin `In()` yüzünden reddedildiğini söyleyen durumlar. */
function isFilterUnsupported(err: unknown): boolean {
  const status = (err as { status?: number } | null)?.status;
  return status === 400 || status === 405 || status === 501;
}

/**
 * Bir anahtar parçasını çeker; `In()` reddedilirse aynı parçayı `or`
 * zincirine bölerek yeniden dener. Çağıranlar bu thunk'ları TEK havuzda
 * koşturur — aşama başına ayrı havuz, eşzamanlılığı sessizce ikiye katlardı.
 */
function keyChunkTask<T>(
  client: DataverseClient,
  entitySet: string,
  field: string,
  keys: string[],
  select: string,
  extraFilter: string | null,
  sink: (rows: T[]) => void
): () => Promise<void> {
  const withExtra = (clause: string) =>
    extraFilter ? `${clause} and (${extraFilter})` : clause;

  const viaOr = async () => {
    for (let i = 0; i < keys.length; i += OR_CHUNK) {
      const res = await client.listAll<T>(entitySet, {
        $select: select,
        $filter: withExtra(`(${orFilter(field, keys.slice(i, i + OR_CHUNK))})`),
      });
      sink(res.value);
    }
  };

  return async () => {
    if (!inFilterSupported) return viaOr();
    try {
      const res = await client.listAll<T>(entitySet, {
        $select: select,
        $filter: withExtra(inFilter(field, keys)),
      });
      sink(res.value);
    } catch (err) {
      if (!isFilterUnsupported(err)) throw err;
      // eslint-disable-next-line no-console
      console.warn(
        "[demurrage] In() reddedildi, or zincirine düşülüyor:",
        err
      );
      inFilterSupported = false;
      await viaOr();
    }
  };
}

/** Bir hesabın parça havuzu ve istek sayacı. */
interface ChunkRunner {
  run: (tasks: Array<() => Promise<void>>) => Promise<void>;
  byKey: <T>(
    entity: string,
    field: string,
    keys: string[],
    select: string,
    extra: string | null,
    sink: (rows: T[]) => void
  ) => Array<() => Promise<void>>;
  /** Havuz DIŞINDA atılan tekil istekleri sayar (satır sorgusu). */
  count: (n: number) => void;
  requests: () => number;
}

function makeChunkRunner(client: DataverseClient): ChunkRunner {
  let requests = 0;
  return {
    run: async (tasks) => {
      requests += tasks.length;
      await runWithConcurrency(tasks, MAX_CONCURRENT_CHUNKS);
    },
    byKey: <T,>(
      entity: string,
      field: string,
      keys: string[],
      select: string,
      extra: string | null,
      sink: (rows: T[]) => void
    ) =>
      chunkByBudget(keys).map((slice) =>
        keyChunkTask<T>(client, entity, field, slice, select, extra, sink)
      ),
    count: (n) => {
      requests += n;
    },
    requests: () => requests,
  };
}

/**
 * Gider satırı → proje. Satırın KENDİ `mserp_projectnum`u varsa hiçbir
 * istek atılmaz; kalanlar dağıtım satırından, o da yoksa boyut zincirinden
 * çözülür (dosyanın başındaki "PROJE BAĞI: ÜÇ KADEMELİ").
 *
 * ⚠️ **DEMURAJ VE FATURALI DETENTION AYNI ZİNCİRİ KULLANIR.** İki kopya,
 * aynı fişi iki sekmede iki farklı projeye bağlayabilirdi. Ölçüldü: faturalı
 * detention'ın `730034` satırı (`TMESMSN000793`, 347.500 USD) projesini
 * SATIRDA taşımıyor, dağıtımın `mserp_etgtryprojid`inden (`PRJ000002471`)
 * buluyor.
 */
async function resolveProjectOf(
  lines: Record<string, unknown>[],
  runner: ChunkRunner
): Promise<(r: Record<string, unknown>) => string> {
  const { run, byKey } = runner;
  const needProject = [
    ...new Set(
      lines
        .filter((r) => !str(r, "mserp_projectnum"))
        .map((r) => str(r, "mserp_expensenum"))
        .filter(Boolean)
    ),
  ];
  const dist: Record<string, unknown>[] = [];
  if (needProject.length > 0) {
    await run(
      byKey<Record<string, unknown>>(
        DIST_ENTITY,
        "mserp_expensenum",
        needProject,
        DIST_SELECT,
        null,
        (rs) => dist.push(...rs)
      )
    );
  }

  const projByExpenseNum = new Map<string, string>();
  const pendingDims = new Map<string, string>();
  for (const d of dist) {
    const num = str(d, "mserp_expensenum");
    if (!num || projByExpenseNum.has(num)) continue;
    const proj = str(d, "mserp_etgtryprojid");
    if (proj) {
      projByExpenseNum.set(num, proj);
      pendingDims.delete(num);
      continue;
    }
    const dim = str(d, "mserp_inventdimid");
    if (dim && !pendingDims.has(num)) pendingDims.set(num, dim);
  }

  // Boyut zinciri — dağıtımı projesiz kalan fişler için son kademe.
  if (pendingDims.size > 0) {
    const projByDim = new Map<string, string>();
    await run(
      byKey<Record<string, unknown>>(
        INVENTDIMB_ENTITY,
        "mserp_inventdimid",
        [...new Set(pendingDims.values())],
        "mserp_inventdimid,mserp_inventdimension2",
        null,
        (rs) => {
          for (const x of rs) {
            const dim = str(x, "mserp_inventdimid");
            const proj = str(x, "mserp_inventdimension2");
            if (dim && proj) projByDim.set(dim, proj);
          }
        }
      )
    );
    for (const [num, dim] of pendingDims) {
      const proj = projByDim.get(dim);
      if (proj) projByExpenseNum.set(num, proj);
    }
  }

  return (r) =>
    str(r, "mserp_projectnum") ||
    projByExpenseNum.get(str(r, "mserp_expensenum")) ||
    "";
}

/**
 * Tüm seferlerin demuraj gideri, proje başına toplanmış.
 *
 * ⚠️ **DÖNEM, DEMURAJ GİDERİNİN TARİHİNE UYGULANIR — PROJENİN OPERASYON
 * PERİYODUNA DEĞİL** (2026-09-16, sahada bildirildi: *"25-26 dönemi
 * projesinin demurajı 26-27'de kesildiyse, 26-27 seçiliyken listede
 * görünmeli; operasyon periyoduna bakmayacağız artık"*).
 *
 * Sebep bir OLGU: demuraj sefer bittikten AYLAR sonra faturalanıyor. Bir
 * tur kapsam projenin operasyon dönemine bağlıydı ve o kurgu, gideri geç
 * kesilmiş her seferi yanlış döneme yazıyordu — hatta bazılarını hiçbir
 * döneme. Kartın sorusu "bu dönemde hangi seferlerin demurajı DOĞDU",
 * yani ölçüt FİŞİN TARİHİ.
 *
 * `window` verilmezse süzgeç yok: "tüm zamanlar".
 *
 * Zincir:
 *   1. satır   kod + metin süzgeci, tenant geneli          (1 istek)
 *   2. başlık  In(expensenum, satırların fişleri) + TARİH  (N parça)
 *   3. hayatta kalan fişler → proje çözümü (dağıtım + boyut)
 *   4. toplama
 *
 * ⚠️ **TARİH BAŞLIKTA, SATIRDA DEĞİL** — bu yüzden sıra tersine döndü.
 * Eski akış dağıtımı satırla PARALEL çekiyordu (tenant geneli 4.450
 * satır, ~5,5 sn); bugün dağıtım yalnız dönemden GEÇEN fişler için
 * isteniyor, yani kapsam daraldıkça iş de daralıyor.
 *
 * ⚠️ **BAŞLIĞI TARİHLE SÜZMEK SUNUCUDA OLMAK ZORUNDA.** Ölçüldü (`pac`,
 * canlı): gider başlığı tablosunda 356.077 kayıt var, FY 26-27'de 14.994.
 * Tarihi istemcide elemek her dönem için 2.765 fişin TAMAMINI ağdan
 * geçirmek demekti.
 *
 * ⚠️ **PROJE KAPSAMI ARTIK SORGUDA YOK.** Kart hâlâ yalnız `TRD-FTB`
 * seferlerini çiziyor ama o süzgeç GÖRÜNÜMDE (`useVesselDemurrage`):
 * dönem artık projeden bağımsız olduğu için sorguya proje listesi
 * vermek, tam da kaçındığımız "operasyon periyoduna bak" kuralını geri
 * getirirdi.
 *
 * Best-effort: çağıran hatayı yutabilir — kart o durumda "hesaplanamadı"
 * der. Kısmi sonuç DÖNMEZ; eksik bir toplam "demuraj yok" diye okunurdu.
 */
export interface DemurrageWindow {
  /** ISO `YYYY-MM-DD`, dahil. */
  from: string;
  /** ISO `YYYY-MM-DD`, dahil. */
  to: string;
}

const LINE_SELECT = [
  "mserp_expensenum",
  "mserp_expenseid",
  "mserp_description",
  "mserp_amountcur",
  "mserp_projectnum",
].join(",");
const DIST_SELECT = "mserp_expensenum,mserp_etgtryprojid,mserp_inventdimid";
const HEADER_SELECT = [
  "mserp_expensenum",
  "mserp_accounttype",
  "mserp_currencycode",
  "mserp_exchratesecond",
  "mserp_transdate",
  "mserp_isreturned",
].join(",");

/**
 * F&O `mserp_isreturned` (başlık) → iade mi? NoYes seçenek kümesi, Evet =
 * 200000001. `actualExpenseRollup.ts` ile `useProjectExpenseLines.ts`teki
 * yardımcının aynısı — üçü birlikte değişir.
 */
function isReturnedYes(h: Record<string, unknown>): boolean {
  const f = String(
    h["mserp_isreturned@OData.Community.Display.V1.FormattedValue"] ?? ""
  )
    .trim()
    .toLowerCase();
  if (f === "yes" || f === "evet") return true;
  if (f === "no" || f === "hayır" || f === "hayir") return false;
  const raw = h.mserp_isreturned;
  return raw === true || raw === 1 || raw === "1" || raw === 200000001;
}

/**
 * Başlık sorgusunun tarih süzgeci.
 *
 * ⚠️ **ÜST SINIR GÜNÜN TAMAMINI KAPSAR.** `mserp_transdate` bir tarih-saat
 * alanı; `le '2027-06-30'` yazmak o günün 00:00'ından sonrasını DÜŞÜRÜR ve
 * dönemin son gününde kesilen fişi kaybeder. Bir sonraki günün başından
 * KÜÇÜK diye sorulur.
 */
function dateFilter(w: DemurrageWindow): string {
  const next = new Date(`${w.to}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  const exclusiveEnd = next.toISOString().slice(0, 10);
  return `mserp_transdate ge ${w.from} and mserp_transdate lt ${exclusiveEnd}`;
}

export async function fetchVesselDemurrage(
  client: DataverseClient,
  window?: DemurrageWindow | null
): Promise<DemurrageProjectRow[]> {
  const t0 = Date.now();
  const runner = makeChunkRunner(client);
  const { run, byKey } = runner;

  // 1) Demuraj satırları. ⚠️ `contains` bu sanal entity'de desteklenmezse
  // (F&O sürümden sürüme değişebiliyor) ESKİ yola düşülür: paylaşık
  // hesapların tamamı çekilir ve metin kapısı istemcide işler. Yavaş ama
  // DOĞRU — sessizce eksik dönmektense.
  runner.count(1);
  let lineRes: { value: Record<string, unknown>[] };
  try {
    lineRes = await client.listAll<Record<string, unknown>>(EXPENSE_ENTITY, {
      $filter: lineCodeFilter(),
      $select: LINE_SELECT,
    });
  } catch (err) {
    if (!isFilterUnsupported(err)) throw err;
    // eslint-disable-next-line no-console
    console.warn(
      "[demurrage] contains() reddedildi, paylaşık hesaplar istemcide eleniyor:",
      err
    );
    runner.count(1);
    lineRes = await client.listAll<Record<string, unknown>>(EXPENSE_ENTITY, {
      $filter: orFilter("mserp_expenseid", [
        ...DEMURRAGE_EXPENSE_IDS,
        ...DEMURRAGE_SHARED_EXPENSE_IDS,
      ]),
      $select: LINE_SELECT,
    });
  }
  const fetched = lineRes.value;
  const candidates = fetched.filter(isDemurrageLine);
  if (candidates.length === 0) return [];

  // 2) Başlıklar — TARİH KAPISI BURADA. Dönem dışındaki fiş hiç dönmez,
  // yani 3. adımın işi kendiliğinden daralır.
  const headers = new Map<string, Record<string, unknown>>();
  const candidateNums = [
    ...new Set(
      candidates.map((r) => str(r, "mserp_expensenum")).filter(Boolean)
    ),
  ];
  await run(
    byKey<Record<string, unknown>>(
      EXPENSE_TABLE_ENTITY,
      "mserp_expensenum",
      candidateNums,
      HEADER_SELECT,
      window ? dateFilter(window) : null,
      (rs) => {
        for (const h of rs) headers.set(str(h, "mserp_expensenum"), h);
      }
    )
  );

  const lines = candidates.filter((r) =>
    headers.has(str(r, "mserp_expensenum"))
  );
  if (lines.length === 0) {
    // eslint-disable-next-line no-console
    console.info(
      "[demurrage] %d/%d satır · dönemde 0 · %d istek · %.1fs",
      candidates.length,
      fetched.length,
      runner.requests(),
      (Date.now() - t0) / 1000
    );
    return [];
  }

  // 3-4) Proje çözümü — YALNIZ dönemden geçen fişler için.
  const projectOf = await resolveProjectOf(lines, runner);

  const unlinked = lines.filter((r) => projectOf(r) === "").length;
  const shared = lines.filter((r) =>
    DEMURRAGE_SHARED_EXPENSE_IDS.includes(str(r, "mserp_expenseid"))
  ).length;
  // eslint-disable-next-line no-console
  console.info(
    "[demurrage] %d/%d satır (%d paylaşık) → dönemde %d (%d projesiz) · %d istek · %.1fs · %s",
    candidates.length,
    fetched.length,
    shared,
    lines.length,
    unlinked,
    runner.requests(),
    (Date.now() - t0) / 1000,
    window ? `${window.from}..${window.to}` : "tüm zamanlar"
  );

  return aggregate(lines, headers, projectOf);
}


/**
 * Yansıtmayı ele, USD'ye çevir, projeye topla. İki strateji de buraya
 * düşer — toplamayı iki kez yazmak, aynı rakamı iki farklı kuralla üreten
 * iki yüzey demekti.
 */
function aggregate(
  lines: Record<string, unknown>[],
  headers: Map<string, Record<string, unknown>>,
  projectOf: (r: Record<string, unknown>) => string
): DemurrageProjectRow[] {
  type Acc = DemurrageProjectRow & { byVoucher: Map<string, { usd: number; date: string | null }> };
  const agg = new Map<string, Acc>();
  for (const r of lines) {
    const voucher = str(r, "mserp_expensenum");
    const header = headers.get(voucher);
    // Başlığı olmayan satır ATILIR: hesap tipini doğrulayamadan toplamak,
    // bir yansıtmayı gider sanma riskidir (aynı katı kural
    // `actualExpenseRollup`ta da var).
    if (!header) continue;

    // Kod VE metin kapısı `isDemurrageLine`de, fetch'in hemen ardında
    // (yansıtma METNİ de orada eleniyor). Burada kalan tek eleme, yalnız
    // BAŞLIK gelince bilinebilen hesap tipi.
    const accountType = Number(header.mserp_accounttype);
    if (Number.isFinite(accountType) && accountType === ACCOUNT_TYPE_CUSTOMER) continue;

    const amount = toUsd(Number(r.mserp_amountcur), header);
    if (amount == null) continue;
    // ⚠️ **İADE FİŞİ GİDERİ AZALTIR** (2026-09-29, sahada bildirildi: *"Kastro
    // 899 küsür geliyor ama gider kartında 298k ve 302k görüyorum"*). İade
    // edilmiş (`mserp_isreturned` = Evet) bir tedarikçi fişi bir GERİ ALMADIR;
    // tutarı artı işaretli yazılıyor ve bu dosya onu gider sayıyordu. Gider
    // kartı ve Power BI iadeyi eksi sayıyor (`actualExpenseRollup`ın işaret
    // kuralı). Ölçüldü (canlı, PRJ000002646): TMES'in gerçek tahliye demurajı
    // 302.552; DTRK'de aynı 298.385 bir kez faturalanıp bir kez iade edilmiş.
    // Eski hesap 302.552 + 298.385 + 298.385 = 899.322, yenisi 302.552.
    // Müşteri (yansıtma) fişleri yukarıda zaten eleniyor, iadeleri de.
    const usd = isReturnedYes(header) ? -amount : amount;

    const projectNo = projectOf(r);
    const date = str(header, "mserp_transdate") || null;
    let p = agg.get(projectNo);
    if (!p) {
      p = { projectNo, totalUsd: 0, lineCount: 0, latestDate: null, invoices: [], byVoucher: new Map() };
      agg.set(projectNo, p);
    }
    p.totalUsd += usd;
    p.lineCount += 1;
    if (date && (!p.latestDate || date > p.latestDate)) p.latestDate = date;
    const inv = p.byVoucher.get(voucher);
    if (inv) inv.usd += usd;
    else p.byVoucher.set(voucher, { usd, date });
  }
  return [...agg.values()]
    .map(({ byVoucher, ...row }) => ({ ...row, invoices: [...byVoucher.values()] }))
    .sort((a, b) => b.totalUsd - a.totalUsd);
}

/**
 * Satır tutarını USD'ye çevirir: `tutar × mserp_exchratesecond`.
 *
 * ⚠️ **BİR TUR `÷100` VARDI VE 17,9M USD KAYBETTİRİYORDU** (2026-09-16,
 * ölçüldü). Yorumu "exchratesecond yüz katıdır (F&O sözleşmesi)" diyordu;
 * ikisi de yanlıştı. Canlı veri: EUR satırlarında kur 0,92-1,06 — yani
 * DÜZ ÇARPAN. 24.629 EUR × 1,0069 = 24.799 USD; ÷100 ise 248 USD veriyordu.
 *
 * Yorum ayrıca "`useProjectExpenseLines` ile birebir aynı hesap" diyordu,
 * DEĞİLDİ: o dosya da (`:580`) `actualExpenseRollup` da (`:763`) düz
 * `amount * header.rate` yazıyor. Bu dosya uygulamadaki TEK sapmaydı.
 *
 * Kuru çözülemeyen satır `null` döner ve toplama GİRMEZ: uydurma bir kur
 * sessizce yanlış bir toplam üretirdi.
 */
function toUsd(
  amount: number,
  header: Record<string, unknown>
): number | null {
  if (!Number.isFinite(amount)) return null;
  const currency = str(header, "mserp_currencycode").toUpperCase();
  if (currency === "USD") return amount;
  const rate = Number(header.mserp_exchratesecond);
  if (!Number.isFinite(rate) || rate === 0) return null;
  return amount * rate;
}

/* ─────────── Faturalı detention ─────────── */

/**
 * Detention'ın FATURALANMIŞ kısmı (2026-10-21, sahada bildirildi: *"2646'da
 * faturalanmamış detention geliyor ama bir de faturalanan 1,056 mln'luk
 * fatura var, no 0799351 — SAMA'ya yansıtılmış, total detention'a
 * eklenmeli"*).
 *
 * Kartın Detention sekmesi o güne kadar YALNIZ gemi planının demuraj
 * notlarını okuyordu (`detentionNotes.ts`). Fatura kesilen detention ise
 * gider fişinde duruyor ve ekrana hiç gelmiyordu. Ölçüldü (canlı):
 *
 *   TMESMSN000791  Vendor    0799351  1.056.250  720230 İHRACAT BULK - BEKLEME/ALIKOYMA
 *   TMESMSN000792  Customer  →SAMA    1.056.250  720230 REFLECTION ... DETENTION MV KASTRO
 *
 * Birincisi gerçek gider, ikincisi SAMA'ya yansıtması. Demuraj sekmesinin
 * kuralı AYNEN uygulanır: tedarikçi fişi sayılır, yansıtma elenir, iade
 * eksi sayılır, dönem FİŞİN tarihine uygulanır.
 *
 * ⚠️ **HESAPLAR** — kod nereye bakılacağını, metin ne sayılacağını söyler
 * (demurajın kuralının aynısı). Ölçüldü (2026-10-21, tenant geneli):
 *
 *   720230  İHRACAT BULK - BEKLEME/ALIKOYMA   16 satır: 8 gider + 8 yansıtma
 *   730034  İTHALAT BULK - YURTDISI DEMORAJ   1 satır "ALIKOYMA / DETENTION"
 *           (kalan 80'i demuraj — demuraj sekmesi onları zaten sayıyor)
 *   720089  MASRAF YANSITMA  ┐ bugün yalnız detention YANSITMALARI var;
 *   720088  DEMURAJ YANSITMA ┘ gerçek bir gider yazılırsa (2695'in demurajı
 *                              gibi) metin kapısı onu yakalar
 *
 * ⚠️ **SAYILMAYANLAR, BİLEREK:** `71IQ1639` (SAMA/MESQ "DETENTION") yansıtmanın
 * KARŞI tarafı — bizim gidere eklemek aynı tutarı iki kez saymak olurdu
 * (ölçüldü: SAMAMSN008769 1.657.287,50 = GENOA'nın DMES gideri). `C702`
 * "Demurrage - container - detention" demuraj sekmesinde sayılıyor; bir satır
 * İKİ sekmede birden görünmez (`isDetentionLine` demuraj satırını reddeder).
 * Gana konteyner (`C052`) ve Belçika (`MOLENBERGNATIE_*`) detention'ları
 * TRD-FTB kapsamında değil.
 */
export const DETENTION_EXPENSE_IDS: readonly string[] = [
  "720230",
  "730034",
  "720089",
  "720088",
] as const;

/**
 * Detention metni — KÖK. `DETEN`/`DETAN` İngilizce yazımı (notlardaki
 * kalıbın aynısı), `KOYMA` Türkçe "ALIKOYMA"yı yakalar. ⚠️ "ALIKOY" DEĞİL:
 * sunucunun `contains`i noktasız/noktalı I'yı birleştirmiyor (`fixedCosts.ts`
 * ölçümü), "alıkoyma" ile "ALIKOYMA" ayrı düşerdi; `KOYMA`nın hiçbir harfi o
 * çiftte değil.
 */
const DETENTION_TEXT = /DETEN|DETAN|KOYMA/;
const DETENTION_TEXT_ROOTS = ["DETEN", "DETAN", "KOYMA"] as const;

function isDetentionLine(r: Record<string, unknown>): boolean {
  if (!DETENTION_EXPENSE_IDS.includes(str(r, "mserp_expenseid"))) return false;
  const text = str(r, "mserp_description").toUpperCase();
  // Yansıtma metni ÖNCE elenir — demurajın sırası. Ölçüldü: DMESMSN001989
  // ("REFLECTION INVOICE … DETENTION MV PILION") SAMA'ya yansıtma ama
  // TEDARİKÇİ İADESİ olarak yazılmış; iade diye eksi sayılsaydı aynı seferin
  // gerçek gideri (DMESMSN001988) sıfırlanırdı.
  if (REFLECTION_TEXT.test(text)) return false;
  if (isDemurrageLine(r)) return false;
  return DETENTION_TEXT.test(text);
}

/** Bir faturanın (fiş × proje) detention tutarı. */
export interface DetentionInvoiceRow {
  projectNo: string;
  /** Gider fişi (`TMESMSN000791`). */
  expenseNum: string;
  /** Tedarikçinin fatura numarası (`0799351`). */
  documentNum: string;
  /** Yansıtma elenmiş, iade eksi, USD. */
  usd: number;
  /** Fişin tarihi (ISO) — dönem buna uygulanır. */
  date: string | null;
}

/**
 * Faturalı detention — TÜM ZAMANLAR, fiş × proje başına.
 *
 * ⚠️ **DÖNEM SORGUDA DEĞİL, KANCADA.** Demuraj dönemi sunucuda süzüyor;
 * burada süzülmez, çünkü kanca faturayı gemi planı NOTUYLA eşleştiriyor ve
 * not ile fatura farklı dönemlere düşebiliyor (not limandaki olayın,
 * fatura fişin tarihinde). Dönemle süzülmüş bir liste, faturası önceki
 * dönemde kesilmiş bir notu "faturasız" sanıp ikinci kez sayardı. Hacim
 * küçük. Ölçüldü (2026-10-21, canlı): sunucu 21 satır döndürüyor, metin ve
 * yansıtma kapısından 10'u geçiyor → 9 fatura, 3 istek (satır · başlık ·
 * TMESMSN000793'ün dağıtımı), ~1-4 sn (soğuk ilk çağrıda 29 sn görüldü).
 */
export async function fetchVesselDetentionInvoices(
  client: DataverseClient
): Promise<DetentionInvoiceRow[]> {
  const t0 = Date.now();
  const runner = makeChunkRunner(client);
  const codes = orFilter("mserp_expenseid", [...DETENTION_EXPENSE_IDS]);
  const text = DETENTION_TEXT_ROOTS.map(
    (t) => `contains(mserp_description,'${t}')`
  ).join(" or ");

  runner.count(1);
  let lineRes: { value: Record<string, unknown>[] };
  try {
    lineRes = await client.listAll<Record<string, unknown>>(EXPENSE_ENTITY, {
      $filter: `(${codes}) and (${text})`,
      $select: LINE_SELECT,
    });
  } catch (err) {
    if (!isFilterUnsupported(err)) throw err;
    // Demurajın yedeğinin aynısı: yavaş ama doğru.
    console.warn("[detention] contains() reddedildi, metin istemcide:", err);
    runner.count(1);
    lineRes = await client.listAll<Record<string, unknown>>(EXPENSE_ENTITY, {
      $filter: codes,
      $select: LINE_SELECT,
    });
  }
  const lines = lineRes.value.filter(isDetentionLine);
  if (lines.length === 0) return [];

  const headers = new Map<string, Record<string, unknown>>();
  await runner.run(
    runner.byKey<Record<string, unknown>>(
      EXPENSE_TABLE_ENTITY,
      "mserp_expensenum",
      [...new Set(lines.map((r) => str(r, "mserp_expensenum")).filter(Boolean))],
      `${HEADER_SELECT},mserp_documentnum`,
      null,
      (rs) => {
        for (const h of rs) headers.set(str(h, "mserp_expensenum"), h);
      }
    )
  );
  const projectOf = await resolveProjectOf(lines, runner);

  const byInvoice = new Map<string, DetentionInvoiceRow>();
  let unlinked = 0;
  for (const r of lines) {
    const num = str(r, "mserp_expensenum");
    const header = headers.get(num);
    // Başlıksız satır ATILIR — hesap tipi doğrulanmadan toplanmaz (demuraj).
    if (!header) continue;
    if (Number(header.mserp_accounttype) === ACCOUNT_TYPE_CUSTOMER) continue;
    const amount = toUsd(Number(r.mserp_amountcur), header);
    if (amount == null) continue;
    const projectNo = projectOf(r);
    if (!projectNo) {
      unlinked += 1;
      continue;
    }
    const key = `${num}|${projectNo}`;
    const prev = byInvoice.get(key);
    const usd = isReturnedYes(header) ? -amount : amount;
    byInvoice.set(key, {
      projectNo,
      expenseNum: num,
      documentNum: str(header, "mserp_documentnum"),
      usd: (prev?.usd ?? 0) + usd,
      date: str(header, "mserp_transdate") || null,
    });
  }
  console.info(
    "[detention] %d satır → %d fatura (%d projesiz) · %d istek · %.1fs",
    lines.length,
    byInvoice.size,
    unlinked,
    runner.requests(),
    (Date.now() - t0) / 1000
  );
  return [...byInvoice.values()];
}
