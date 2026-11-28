import * as React from "react";
import { fetchFixedCosts } from "@/freight/lib/dataverse/v2/fixedCostLines";
import { readFixedCosts, writeFixedCosts } from "@/freight/lib/storage/fixedCostsStore";
import {
  type FixedCostsResult,
  type FetchProgress,
  type DateBasis,
} from "@/freight/lib/dataverse/fixedCosts";

/**
 * Seçili dönemin fiş hareketleri.
 *
 * Önbellek iki katlı: bellekte (sayfalar arası gidip gelme) ve kişiye bağlı kalıcı kopya
 * (`fixedCostsStore.ts`, IndexedDB, çıkışta silinir). F&O'nun satır tablosu soğukken 30-40 sn
 * sürüyor; sayfa saklı kopyayla anında açılır. Kopya `STALE_MS`'ten eskiyse güncel satırlar arkada
 * çekilir (`isRefetching`), sayfa açık kaldıkça da aynı süre dolunca kendiliğinden tazelenir.
 *
 * İki ayrı yüklenme hâli vardır ve sayfa ikisini farklı giydirir:
 *
 *   • `isLoading`   — elde HİÇ veri yokken çekiliyor (ilk açılış ya da
 *     önbelleksiz dönem değişimi). Sayfa merkez sahneyi gösterir.
 *   • `isRefetching` — AYNI dönem, eldeki satırlar ekranda dururken
 *     tazeleniyor (Yenile). Çerçeve korunur, eski satırlar soluklaşır.
 *     Yenile'nin eski davranışı — satırları söküp sayfayı boşaltmak —
 *     stale-while-revalidate ile değiştirildi; DÖNEM değişince ise sonuç
 *     bilerek sıfırlanır: başka dönemin parası yeni tarihlerin altında
 *     bir an bile görünmemeli.
 */
const cache = new Map<string, FixedCostsResult>();
/** Kaç dönem bellekte tutulsun — kullanıcı tarih aralığıyla oynadıkça harita
 *  sınırsız büyümesin diye en eski girdi düşülür. */
const CACHE_LIMIT = 8;
/**
 * Bütçe SATIR sayısıyla da tutulur, yalnızca girdi sayısıyla değil.
 *
 * Girdi başına maliyet sabit değil: bir aylık dönem ~5.000 satır, on iki
 * aylık dönem ~60.000 satır ve satırlar cari adı, hareket metni ve tutar
 * taşıyor. "En fazla sekiz girdi" kuralı tek başına, sekiz uzun dönem seçen
 * bir kullanıcıda sekiz tam yılı bellekte tutmak anlamına geliyordu — bu
 * sayfa gün boyu açık kalıyor ve o bellek geri alınamıyor.
 *
 * 120.000 satır kabaca iki tam yıllık dönem eder: geri dönülen dönem hâlâ
 * anında geliyor, ama üst sınır var. Ekrandaki dönem asla düşürülmez (en son
 * eklenen, sıranın sonundadır ve tahliye baştan yapılır).
 */
const ROW_BUDGET = 120_000;

function rowCount(): number {
  let total = 0;
  for (const entry of cache.values()) total += entry.rows.length;
  return total;
}

function evictOldest(): boolean {
  const oldest = cache.keys().next();
  if (oldest.done) return false;
  cache.delete(oldest.value);
  return true;
}

function remember(key: string, result: FixedCostsResult): void {
  // Yeniden eklenen anahtar sıranın SONUNA gitsin: ekleme sırası aynı zamanda
  // "en son kullanılan" sırasıdır ve tahliye baştan başlar.
  cache.delete(key);
  cache.set(key, result);
  while (cache.size > CACHE_LIMIT) {
    if (!evictOldest()) break;
  }
  while (cache.size > 1 && rowCount() > ROW_BUDGET) {
    if (!evictOldest()) break;
  }
}

/** Bu süreden eski satırlar arkada tazelenir (Yenile her zaman hemen çeker). */
const STALE_MS = 60 * 60 * 1000;
const isStale = (r: FixedCostsResult) => Date.now() - r.fetchedAt >= STALE_MS;

const IDLE_PROGRESS: FetchProgress = {
  ratio: 0,
  rows: 0,
  phase: "scan",
  slicesDone: 0,
  sliceCount: 0,
  scannedVouchers: 0,
};

export interface UseFixedCostsState {
  rows: FixedCostsResult["rows"];
  scannedVouchers: number;
  fetchedAt: number | null;
  /** Elde veri yokken çekiliyor — merkez sahne. */
  isLoading: boolean;
  /** Eldeki satırlar ekranda dururken tazeleniyor — çerçeve korunur. */
  isRefetching: boolean;
  /** 0–1; eski tüketiciler için `progressInfo.ratio` kısayolu. */
  progress: number;
  /** Fazlı ilerleme — yükleme sahnesi bunu anlatır. */
  progressInfo: FetchProgress;
  error: string | null;
  /** Önbelleği atlayıp yeniden çeker. */
  refresh: () => void;
}

interface State {
  key: string;
  result: FixedCostsResult | null;
  fetching: boolean;
  progressInfo: FetchProgress;
  error: string | null;
}

export function useFixedCosts(
  from: string,
  to: string,
  options?: { enabled?: boolean; dateBasis?: DateBasis },
): UseFixedCostsState {
  // `enabled` sekme tembel çekimi içindir: `client.ts` imzasında
  // `AbortSignal` yok, yani uçmuş bir istek gerçekten iptal edilemiyor —
  // tek çare hiç başlatmamak. Kullanıcı Gerçekleşen sekmesindeyken bütçe
  // sorgusu, Bütçe sekmesindeyken fiş taraması gitmez.
  const enabled = options?.enabled ?? true;
  // Temel ÖNBELLEK ANAHTARINA girer: aynı dönem iki temelde iki AYRI kayıt
  // kümesi demek (süzgeç sunucuda çalışıyor). Anahtara koymasaydık temel
  // değiştirilince ekranda eski kümenin verisi kalır ve rakamlar sessizce
  // yanlış olurdu.
  const dateBasis = options?.dateBasis ?? "invoice";
  const key = `${from}..${to}..${dateBasis}`;
  const [state, setState] = React.useState<State>(() => {
    const cached = cache.get(key);
    return {
      key,
      result: cached ?? null,
      fetching: enabled && !cached,
      progressInfo: cached ? { ...IDLE_PROGRESS, ratio: 1 } : IDLE_PROGRESS,
      error: null,
    };
  });
  // Yenile aynı dönemi yeniden çeker: anahtar değişmediği için efekt bir
  // sayaçla tetiklenir, önbellek atlaması ise TEK SEFERLİK bir bayrakla
  // yapılır — kalıcı olsaydı ilk yenilemeden sonra önbellek bir daha
  // kullanılmazdı.
  const [reloadToken, setReloadToken] = React.useState(0);
  const skipCacheRef = React.useRef(false);

  React.useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    const skipCache = skipCacheRef.current;
    skipCacheRef.current = false;
    const memory = skipCache ? undefined : cache.get(key);
    const show = (result: FixedCostsResult) =>
      setState({ key, result, fetching: false, progressInfo: { ...IDLE_PROGRESS, ratio: 1 }, error: null });
    if (memory && !isStale(memory)) {
      show(memory);
      return;
    }
    // Yenile (aynı anahtar, skipCache) ve bayat kopya eldeki sonucu KORUR — satırlar solgun da olsa
    // ekranda kalır. Dönem değişimi ise sonucu düşürür.
    setState((s) => ({
      key,
      result: memory ?? (s.key === key ? s.result : null),
      fetching: true,
      progressInfo: IDLE_PROGRESS,
      error: null,
    }));
    const saved = skipCache || memory ? Promise.resolve(null) : readFixedCosts(key);
    void saved.then((persisted) => {
      if (cancelled) return;
      if (persisted) {
        remember(key, persisted);
        if (!isStale(persisted)) {
          show(persisted);
          return;
        }
        setState((s) => ({ ...s, key, result: persisted, fetching: true }));
      }
      load();
    });
    const load = () =>
      fetchFixedCosts(
      from,
      to,
      (p: FetchProgress) => {
        if (!cancelled) {
          setState((s) => (s.key === key ? { ...s, progressInfo: p } : s));
        }
      },
      dateBasis,
    )
      .then((result) => {
        remember(key, result);
        void writeFixedCosts(key, result);
        if (!cancelled) {
          // Son anlatım korunur, yalnız oran 1'e çekilir: sahne çıkış tutması
          // boyunca hâlâ ekranda ve CANLI — IDLE'a sıfırlamak fazı "taranıyor"a
          // geri sardırıp sayaçları 0'a akıtıyordu (ölçüldü). Cancelled bayrağı
          // s.key === key garantisi verir.
          setState((s) => ({
            key,
            result,
            fetching: false,
            progressInfo: { ...s.progressInfo, ratio: 1 },
            error: null,
          }));
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        // Yenileme hatası eldeki satırları söküp götürmez: bayat veri +
        // hata bandı, boş sayfa + hata bandından daha faydalı.
        setState((s) => ({
          key,
          result: s.key === key ? s.result : null,
          fetching: false,
          progressInfo: { ...s.progressInfo, ratio: 1 },
          error: err instanceof Error ? err.message : String(err),
        }));
      });
    return () => {
      cancelled = true;
    };
  }, [key, from, to, dateBasis, reloadToken, enabled]);

  const refresh = React.useCallback(() => {
    cache.delete(key);
    skipCacheRef.current = true;
    setReloadToken((n) => n + 1);
  }, [key]);

  // Sayfa açık kaldıkça: gösterilen satırlar `STALE_MS`'i doldurunca arkada tazelenir.
  const shownAt = state.key === key && !state.fetching ? state.result?.fetchedAt : undefined;
  React.useEffect(() => {
    if (!enabled || shownAt === undefined) return;
    const t = window.setTimeout(() => {
      skipCacheRef.current = true;
      setReloadToken((n) => n + 1);
    }, Math.max(0, shownAt + STALE_MS - Date.now()));
    return () => window.clearTimeout(t);
  }, [enabled, shownAt]);

  return {
    rows: state.result?.rows ?? [],
    scannedVouchers: state.result?.scannedVouchers ?? 0,
    fetchedAt: state.result?.fetchedAt ?? null,
    isLoading: state.fetching && state.result === null,
    isRefetching: state.fetching && state.result !== null,
    progress: state.progressInfo.ratio,
    progressInfo: state.progressInfo,
    error: state.error,
    refresh,
  };
}
