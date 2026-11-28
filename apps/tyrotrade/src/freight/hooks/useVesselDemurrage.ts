import * as React from "react";
import { getDataverseClient } from "@/freight/lib/dataverse";
import {
  CACHE_UPDATED_EVENT,
  cacheFingerprint,
  readCache,
  writeCache,
  type CacheUpdatedDetail,
} from "@/freight/lib/storage/entityCache";
import {
  fetchVesselDemurrage,
  type DemurrageProjectRow,
  type DemurrageWindow,
} from "@/freight/lib/dataverse/demurrage";
import {
  buildProjectNameLookup,
  buildVesselLabelLookup,
} from "@/freight/lib/vesselLabel";
import { parseDemurrageNote } from "@/freight/lib/demurrageNotes";
import { MIRROR_FRESH_MS } from "@/freight/lib/mirrorRefresh";
import {
  NOTE_SIDES,
  dropBilledNotes,
  firstLocalDate,
  inWindow,
  type NoteItem,
} from "@/freight/lib/shipNoteMatching";

/** Hesaplanmış demuraj toplamlarının önbelleği.
 *
 * ⚠️ Etiket bir CACHE-BUST sürümüdür ve hesabın KAPSAMI ya da MATEMATİĞİ
 * değişince artırılır — yoksa eski rakam 6 saat daha ekranda kalır.
 *   v1 → v2  tenant geneli yerine yalnız aynanın (TRD-FTB) projeleri
 *   v2 → v3  paylaşık hesaplardaki (720088/720089) demuraj satırları da
 *            sayılıyor (bkz. `demurrage.ts`)
 *   v3 → v4  metin kapısı ADANMIŞ hesaplarda da uygulanıyor: açıklamasında
 *            demuraj geçmeyen satır artık hiçbir hesapta sayılmıyor
 *   v4 → v6  dönem artık GİDERİN TARİHİNE uygulanıyor, projenin operasyon
 *            periyoduna değil — aynı dönemin listesi başka projeler taşıyor
 *   v6 → v7  iade edilmiş fiş (`mserp_isreturned`) artık EKSİ sayılıyor
 *   v7 → v8  satır fiş kırılımını (`invoices`) da taşıyor — gemi planı
 *            notundaki tahmini demuraj faturayla onunla eşleştiriliyor */
const DEMURRAGE_CACHE = "vesselDemurrage_v8";

/**
 * Önbellek anahtarı DÖNEMİ TAŞIR: `vesselDemurrage_v8_2026-07-01_2027-06-30`.
 *
 * ⚠️ Hesap dönem penceresine göre yapılıyor, yani "26-27" ile "tüm
 * zamanlar" AYRI sonuçlar. Tek anahtarda tutmak, dönem değiştiren kişiye
 * bir öncekinin rakamını gösterirdi. Dönem seçeneği sayılı, anahtar sayısı
 * da sınırlı. Pencere HAM yazılır — bir hash okunmuyor ve depolama
 * envanterine bakan kişi hangi dönemin önbellekte olduğunu görebilmeli.
 */
/**
 * Dönem çipine basıldıktan sonra hesabın başlaması için beklenen süre.
 * Kullanıcı çipler arasında gezinirken her dönemi taramamak için; efektin
 * temizliği bekleyen turu iptal ediyor.
 */
const AUTO_FETCH_DELAY_MS = 400;

function windowKey(w: DemurrageWindow | null): string {
  return w ? `${DEMURRAGE_CACHE}_${w.from}_${w.to}` : `${DEMURRAGE_CACHE}_all`;
}

/** Gemi planı — sefer adı buradan gelir (Ödeme Bekleyen kartıyla aynı kaynak). */
export const SHIP_ENTITY_SET = "mserp_tryaiprojectshiprelationentities";
/** Proje başlığı — `mserp_traderid` / `mserp_maintraderid` taşır. */
export const PROJECT_ENTITY_SET = "mserp_etgtryprojecttableentities";
/** Alt proje başlığı — trader'ı ebeveyninden devralır. */
export const SUBPROJECT_ENTITY_SET = "mserp_trysubprojectentities";

/**
 * Kartın kapsamı — kardeşi "Ödeme Bekleyen Gemiler" ile AYNI trader.
 * İkisi aynı satırda yan yana duruyor; farklı kapsamlar seçmek, aynı
 * ekranda "hangi gemiler" sorusuna iki cevap vermek olurdu.
 */
export const DEMURRAGE_TRADER = "TRD-FTB";

/** Önbellek bu süreden eskiyse bir sonraki mount'ta arka planda tazelenir. Aynanın "taze"
 *  tanımıyla AYNI (1 saat): sayfa bir saate kadar yerelden okur, sonra girişte kendini yeniler.
 *  Detention da bunu okur. */
export const STALE_AFTER_MS = MIRROR_FRESH_MS;

export interface VesselDemurrageRow {
  projectNo: string;
  /** Gemi adı; okunabilir bir ad yoksa BOŞ — kart "—" yazar
   *  (kural `lib/vesselLabel.ts`). */
  label: string;
  totalUsd: number;
  lineCount: number;
  latestDate: string | null;
  /** Toplamın gemi planı NOTUNDAN gelen, henüz faturalanmamış kısmı (USD).
   *  Demurajda; detention satırı faturalı kısmı `billedUsd` ile taşır. */
  estimatedUsd?: number;
}

export interface VesselDemurrage {
  rows: VesselDemurrageRow[];
  totalUsd: number;
  count: number;
  /** Son başarılı hesabın ISO zamanı; hiç hesaplanmadıysa null. */
  fetchedAt: string | null;
  isFetching: boolean;
  error: string | null;
  refresh: () => void;
}

/**
 * 🔒 Salt okunur kanca — "Gemi Demurajları" kartının modeli.
 *
 * İki kaynağı birleştirir: demuraj toplamları AĞDAN (önbelleğe yazılır,
 * bkz. `demurrage.ts`), sefer adı ve trader kapsamı ise zaten elde olan
 * FREIGHT AYNASINDAN. Ayna tarafı kardeş kartın (`usePendingPayments`)
 * kullandığı üç önbelleğin aynısı.
 *
 * ⚠️ **KARDEŞ KARTIN AKSİNE BU KART AĞA ÇIKAR.** Ödeme durumu gemi planı
 * satırında duruyor ve ayna onu zaten taşıyor; demuraj ise gider satırı
 * zincirinden türüyor ve o zincir aynada YOK. Bu yüzden sonuç önbelleğe
 * yazılır ve 6 saat taze sayılır — kart her açılışta değil, günde birkaç
 * kez hesaplar. İsteğin kendisinin neden ve nasıl küçüldüğü
 * `demurrage.ts`in "MALİYET" bölümünde ölçümleriyle yazılı.
 *
 * ⚠️ **DÖNEM SORGUDA, TRADER GÖRÜNÜMDE.** Pencere (`DemurrageWindow`)
 * doğrudan `fetchVesselDemurrage`e geçiyor ve dönem dışı fişin başlığı
 * bile dönmüyor; `TRD-FTB` süzgeci ise burada, hazır satırların üstünde
 * işliyor. Ayrım bilinçli: dönem bir SORU (hangi dönemin gideri), trader
 * bir KAPSAM (bu kart hangi portföyü çiziyor).
 *
 * ⚠️ **DÖNEM PROJEYE DEĞİL GİDERİN TARİHİNE UYGULANIR** (2026-09-16,
 * sahada bildirildi: *"25-26 projesinin demurajı 26-27'de kesildiyse orada
 * görünmeli; operasyon periyoduna bakmayacağız"*). Bir tur kapsam sayfanın
 * süzülmüş PROJE kümesiydi; demuraj sefer bittikten aylar sonra
 * faturalandığı için o kurgu gideri yanlış döneme yazıyordu.
 *
 * ⚠️ **HESAP ARKA PLANDA BAŞLAR, SAYFAYI BEKLETMEZ.** Önbellek boşken
 * kart "hesaplanıyor" der ve öteki kartlar normal çizilir. Beklemeyi
 * sayfaya yaymak, demuraj yüzünden bütün E.M Bakış'ı geciktirmek olurdu.
 */
export function useVesselDemurrage(
  /**
   * Sayfanın DÖNEM penceresi (`applyPeriodFilter`in tarih aralığı).
   * `null` = "tüm zamanlar".
   *
   * ⚠️ **PENCERE GİDERİN TARİHİNE UYGULANIR, PROJENİN OPERASYON
   * PERİYODUNA DEĞİL** — gerekçe ve ölçüm `demurrage.ts`te. Bu yüzden
   * kanca artık proje kimliği ALMIYOR: bir proje listesi, tam da terk
   * edilen kuralın kendisiydi.
   */
  period?: DemurrageWindow | null
): VesselDemurrage {
  // ⚠️ **HESABIN KAPSAMI DA BU KÜMEDİR** (2026-09-16, sahada soruldu:
  // *"26-27'de 14 proje var, niye bu kadar sürüyor"*). Bir tur ağa giden
  // sorgu aynanın TAMAMIYLA (~850 proje) kuruluyordu ve dönem süzgeci
  // yalnız ekranda işliyordu; ölçüldü — tenant geneli 3.376 satır / 2.765
  // fiş / ~22 istek, 14 projelik dönem ise 251 satır / ~6 istek.
  // Pencere her render'da yeni bir nesne olarak gelebiliyor; anahtar
  // DEĞERDEN türetilir, kimlikten değil.
  const from = period?.from ?? null;
  const to = period?.to ?? null;
  const windowRef = React.useMemo<DemurrageWindow | null>(
    () => (from && to ? { from, to } : null),
    [from, to]
  );
  const cacheKey = React.useMemo(() => windowKey(windowRef), [windowRef]);
  const fpDemurrage = useCacheFingerprint(cacheKey);
  const fpShip = useCacheFingerprint(SHIP_ENTITY_SET);
  const fpProjects = useCacheFingerprint(PROJECT_ENTITY_SET);
  const fpSubProjects = useCacheFingerprint(SUBPROJECT_ENTITY_SET);

  /**
   * Proje → trader. Kart TRD-FTB seferlerini çiziyor; sayfanın dönem
   * süzgeci zaten o kapsamdan geliyor ama kanca başka bir yüzeyden de
   * çağrılabilir, o yüzden trader kontrolü YERİNDE KALIR.
   */
  const traderByProjectId = React.useMemo(
    () =>
      buildTraderLookup(
        readCache<Record<string, unknown>>(PROJECT_ENTITY_SET)?.value ?? [],
        readCache<Record<string, unknown>>(SUBPROJECT_ENTITY_SET)?.value ?? []
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [fpProjects, fpSubProjects]
  );

  const [isFetching, setIsFetching] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const snapshot = React.useMemo(() => {
    const cached = readCache<DemurrageProjectRow>(cacheKey);
    return {
      rows: cached?.value ?? [],
      fetchedAt: cached?.fetchedAt ?? null,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fpDemurrage, cacheKey]);

  const runFetch = React.useCallback(async (w: DemurrageWindow | null) => {
    setIsFetching(true);
    setError(null);
    try {
      const rows = await fetchVesselDemurrage(getDataverseClient(), w);
      writeCache(windowKey(w), {
        fetchedAt: new Date().toISOString(),
        value: rows,
      });
    } catch (err) {
      console.warn("[useVesselDemurrage] fetch failed:", err);
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setIsFetching(false);
    }
  }, []);

  // Sekme başına EN FAZLA bir otomatik hesap. Ref, `setState`in efekt
  // gövdesinde çağrılmasını da önlüyor: `runFetch` bir mikro-görevde
  // başlatılır, yani efekt senkron olarak durum yazmaz.
  // ⚠️ **BAYRAK DÖNEM BAŞINA, SEKME BAŞINA DEĞİL — ÖLÇÜLMÜŞ HATA**
  // (2026-09-16, sahada bildirildi: *"E.M Bakış'ta filtre değişince dönem
  // demurajını neden hesaplamıyorsun, güncel değilse"*). Bayrak düz bir
  // `boolean`dı ve "sekme başına EN FAZLA bir otomatik hesap" diyordu; o
  // kural hesap TENANT GENELİ ve dönemden BAĞIMSIZKEN doğruydu. Dönem
  // pencereye bağlanınca her dönem AYRI bir hesap oldu ve tek bayrak
  // ikincisini sonsuza dek engelledi: kullanıcı çipi değiştiriyor, kart boş
  // kalıyor ve ancak "Yeniden hesapla"ya basınca doluyordu.
  const autoRanRef = React.useRef<Set<string>>(new Set());
  React.useEffect(() => {
    if (autoRanRef.current.has(cacheKey)) return;
    // ⚠️ Ayna beklenmez: hesap artık PROJEDEN değil TARİHTEN türüyor,
    // yani aynanın gelip gelmemesi sorgunun kapsamını değiştirmiyor.
    // Ayna yalnız ekranda (trader süzgeci ve sefer adı) gerekiyor.
    const { fetchedAt } = snapshot;
    const fresh =
      fetchedAt != null &&
      Date.now() - new Date(fetchedAt).getTime() < STALE_AFTER_MS;
    if (fresh) return;
    // ⚠️ **GECİKME ŞART: ÇİPLER ARASINDA GEZİNMEK HER DÖNEMİ TARAMASIN.**
    // Efekt dönem değişince yeniden koşuyor ve temizlik bekleyen zamanlayıcıyı
    // İPTAL ediyor — yani yalnız kullanıcının ÜSTÜNDE DURDUĞU dönem hesaplanır.
    // 0 ms ile üç çipe hızlıca basmak üç tarama başlatırdı.
    const id = window.setTimeout(() => {
      // İşaret İSTEKTEN HEMEN ÖNCE konur, zamanlayıcı kurulurken DEĞİL:
      // iptal edilen bir tur dönemi kalıcı olarak ölü bırakırdı.
      autoRanRef.current.add(cacheKey);
      void runFetch(windowRef);
    }, AUTO_FETCH_DELAY_MS);
    return () => window.clearTimeout(id);
  }, [snapshot, runFetch, windowRef, cacheKey]);

  const model = React.useMemo(
    () =>
      composeDemurrage({
        // ⚠️ Faturalar gelmeden not EKLENMEZ: eski notların çoğu zaten
        // faturalanmış TAM tutar ve ancak faturayla eşleşince düşüyor. Fatura
        // yokken notları çizmek, kartı birkaç saniye büyük ve yanlış bir
        // rakamla açardı; kart o sırada "hesaplanıyor" der.
        invoiceRows: snapshot.fetchedAt != null ? snapshot.rows : null,
        shipRows:
          readCache<Record<string, unknown>>(SHIP_ENTITY_SET)?.value ?? [],
        projectRows:
          readCache<Record<string, unknown>>(PROJECT_ENTITY_SET)?.value ?? [],
        subProjectRows:
          readCache<Record<string, unknown>>(SUBPROJECT_ENTITY_SET)?.value ??
          [],
        traders: traderByProjectId,
        from,
        to,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [snapshot, fpShip, fpProjects, fpSubProjects, traderByProjectId, from, to]
  );

  return {
    ...model,
    fetchedAt: snapshot.fetchedAt,
    isFetching,
    error,
    refresh: React.useCallback(
      () => void runFetch(windowRef),
      [runFetch, windowRef]
    ),
  };
}

/** Bu tarihten (liman tarihi, dahil) önceki gemi planı notları sayılmaz —
 *  gerekçe `composeDemurrage`ın yorumunda. */
export const NOTES_FROM = "2026-07-01";

/**
 * Faturalı demuraj + gemi planı notundaki tahmini demuraj → satırlar. Kancanın
 * tüm hesabı; aynadan bağımsız SAF fonksiyon, ki ölçüm ekranın çağırdığı
 * kodun KENDİSİNİ çağırabilsin (`composeDetention`ın deseni).
 *
 * ⚠️ **TAHMİNİ DEMURAJ NOTTAN GELİR** (sahada bildirildi:
 * *"CS FORTUNE 2826'da tahmini demuraj yazılı ama gelmiyor"*). Operasyon
 * faturası henüz kesilmemiş demurajı gemi planının demuraj notuna yazıyor,
 * fatura kesilince notu KALAN tutarla güncelliyor. Kart o güne kadar yalnız
 * faturayı sayıyordu; artık detention sekmesi gibi fatura + not. Notun
 * okunuşu `demurrageNotes.ts`te.
 *
 * ⚠️ **AYNI DEMURAJ İKİ KEZ SAYILMAZ.** Eski notların çoğu güncellenmemiş,
 * faturalanmış TAM tutarı taşıyor (ölçüldü: `PRJ000002646` notu 302.552,08 =
 * TMESMSN000767). Not, aynı projenin bir fişine ya da fişlerinin toplamına
 * (±1 USD) eşitse düşer — `dropBilledNotes`, detention'ın kuralı.
 *
 * ⚠️ **YALNIZ `NOTES_FROM` VE SONRASI LİMAN TARİHLİ NOTLAR.**
 * "Not = kalan tutar" kuralı yeni; eski seferlerin notları o günün tam
 * tutarı ve çoğu faturayla birebir tutmuyor (ölçüldü: FAIRCHEM
 * SWORD notu 562.500, faturası 650.000; tüm zamanlarda eşleşmeyen eski
 * notlar +3,3M). Sınırsız saymak geçmiş dönemleri şişirirdi; 26-27'de
 * sonuç sınırla ve sınırsız birebir aynı.
 *
 * ⚠️ **EŞLEŞTİRME ELDEKİ FATURALARLA.** Demuraj faturaları DÖNEM sorgusuyla
 * geliyor (`fetchVesselDemurrage`, tarih süzgeci sunucuda); yani notla
 * eşleşecek fatura başka bir dönemde kesildiyse bu dönemin listesinde yok.
 * Ölçüldü: 26-27'de dönem içi ve tüm zamanlar eşleştirmesi aynı sonucu
 * veriyor. Kural notu güncel tutmak olduğu için kabul edilen sınır
 * (`docs/features/em-bakis-demuraj.md` › TAHMİNİ DEMURAJ).
 */
export function composeDemurrage(input: {
  /** Dönemin faturalı demurajı; henüz hesaplanmadıysa null (not da eklenmez). */
  invoiceRows: DemurrageProjectRow[] | null;
  shipRows: Record<string, unknown>[];
  projectRows: Record<string, unknown>[];
  subProjectRows: Record<string, unknown>[];
  /** Hazır trader haritası (kanca memo'luyor); yoksa satırlardan kurulur. */
  traders?: Map<string, { traderNo: string; mainTraderNo: string }>;
  from: string | null;
  to: string | null;
}): { rows: VesselDemurrageRow[]; totalUsd: number; count: number } {
  const { invoiceRows, shipRows, from, to } = input;
  const traders =
    input.traders ?? buildTraderLookup(input.projectRows, input.subProjectRows);
  const inScope = (projectNo: string) => {
    const trader = traders.get(projectNo);
    return (
      trader?.traderNo === DEMURRAGE_TRADER ||
      trader?.mainTraderNo === DEMURRAGE_TRADER
    );
  };
  const labels = buildLabelLookup(
    shipRows,
    input.projectRows,
    input.subProjectRows
  );

  const billedByProject = new Map<string, DemurrageProjectRow>();
  for (const r of invoiceRows ?? []) {
    if (inScope(r.projectNo)) billedByProject.set(r.projectNo, r);
  }

  const notesByProject = new Map<string, NoteItem[]>();
  const skipped: string[] = [];
  if (invoiceRows) {
    for (const s of shipRows) {
      const projectNo = readStr(s, "mserp_tryshipprojid").trim();
      if (!projectNo || !inScope(projectNo)) continue;
      for (const side of NOTE_SIDES) {
        const parsed = parseDemurrageNote(readStr(s, side.field));
        skipped.push(...parsed.skipped.map((m) => `${projectNo}: ${m}`));
        if (parsed.amounts.length === 0) continue;
        const date = firstLocalDate(s, side.dates);
        if (date != null && date < NOTES_FROM) continue;
        const list = notesByProject.get(projectNo) ?? [];
        for (const a of parsed.amounts) {
          list.push({ usd: a.usd, date, billed: false });
        }
        notesByProject.set(projectNo, list);
      }
    }
  }
  if (skipped.length > 0) {
    // USD dışı yazılmış demuraj SESSİZCE düşmez (bkz. demurrageNotes.ts).
    console.warn("[demurrage] USD dışı not tutarı sayılmadı:", skipped);
  }

  const rows: VesselDemurrageRow[] = [];
  const matched: string[] = [];
  for (const projectNo of new Set([
    ...billedByProject.keys(),
    ...notesByProject.keys(),
  ])) {
    const billed = billedByProject.get(projectNo);
    const notes = dropBilledNotes(
      notesByProject.get(projectNo) ?? [],
      billed?.invoices ?? [],
      (usd) => matched.push(`${projectNo}: ${usd}`)
    ).filter((n) => inWindow(n.date, from, to));
    const estimatedUsd = notes.reduce((s, n) => s + n.usd, 0);
    const totalUsd = (billed?.totalUsd ?? 0) + estimatedUsd;
    // Tutarı sıfır ya da eksi olan proje ÇİZİLMEZ: kart "bu seferde ne
    // kadar demuraj ödendi" sorusunu cevaplıyor ve sıfır bir cevap değil.
    if (!(totalUsd > 0)) continue;
    rows.push({
      projectNo,
      label: labels.get(projectNo) ?? "",
      totalUsd,
      // Fiş satırı sayısı — notlar satır değil, ayrıca `estimatedUsd`.
      lineCount: billed?.lineCount ?? 0,
      latestDate: billed?.latestDate ?? null,
      estimatedUsd,
    });
  }
  if (matched.length > 0) {
    // Teşhis: hangi not faturasıyla eşleşip düştü.
    console.info("[demurrage] faturalanmış not (sayılmadı):", matched);
  }
  rows.sort((a, b) => b.totalUsd - a.totalUsd);
  return {
    rows,
    totalUsd: rows.reduce((sum, r) => sum + r.totalUsd, 0),
    count: rows.length,
  };
}

export function readStr(r: Record<string, unknown>, k: string): string {
  const v = r[k];
  return typeof v === "string" ? v : v == null ? "" : String(v);
}

/** Proje → gemi adı. Kural `lib/vesselLabel.ts`te ve "Ödeme Bekleyen
 *  Gemiler" kartıyla ORTAK — iki kart aynı sefere aynı adı demeli. Ad yoksa
 *  haritada yok; çağıran boş dizeye düşer. */
export function buildLabelLookup(
  shipRows: Record<string, unknown>[],
  projectRows: Record<string, unknown>[],
  subProjectRows: Record<string, unknown>[]
): Map<string, string> {
  return buildVesselLabelLookup(
    shipRows,
    buildProjectNameLookup(projectRows, subProjectRows)
  );
}

/** Proje (ve yükseltilmiş alt proje) → trader kodları. Alt proje trader
 *  kolonu taşımaz, ebeveyninden devralır. */
export function buildTraderLookup(
  projectRows: Record<string, unknown>[],
  subProjectRows: Record<string, unknown>[]
): Map<string, { traderNo: string; mainTraderNo: string }> {
  const byParentId = new Map<
    string,
    { traderNo: string; mainTraderNo: string }
  >();
  for (const p of projectRows) {
    const projid = readStr(p, "mserp_projid").trim();
    if (!projid) continue;
    byParentId.set(projid, {
      traderNo: readStr(p, "mserp_traderid").trim(),
      mainTraderNo: readStr(p, "mserp_maintraderid").trim(),
    });
  }
  const lookup = new Map(byParentId);
  for (const sp of subProjectRows) {
    const subProjid = readStr(sp, "mserp_subprojectid").trim();
    if (!subProjid) continue;
    const inherited = byParentId.get(readStr(sp, "mserp_projid").trim());
    if (inherited) lookup.set(subProjid, inherited);
  }
  return lookup;
}

/* ─────────── Cache fingerprint (kardeş kancalarla aynı desen) ─────────── */

export function useCacheFingerprint(entitySet: string): string {
  const [fp, setFp] = React.useState(() => cacheFingerprint(entitySet));
  React.useEffect(() => {
    const storageHandler = (e: StorageEvent) => {
      if (!e.key || e.key === `tyro:dv:${entitySet}`) {
        setFp(cacheFingerprint(entitySet));
      }
    };
    const cacheHandler = (e: Event) => {
      const detail = (e as CustomEvent<CacheUpdatedDetail>).detail;
      if (!detail || detail.entitySet === entitySet) {
        setFp(cacheFingerprint(entitySet));
      }
    };
    window.addEventListener("storage", storageHandler);
    window.addEventListener(CACHE_UPDATED_EVENT, cacheHandler);
    const fresh = cacheFingerprint(entitySet);
    if (fresh !== fp) setFp(fresh);
    return () => {
      window.removeEventListener("storage", storageHandler);
      window.removeEventListener(CACHE_UPDATED_EVENT, cacheHandler);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entitySet]);
  return fp;
}
