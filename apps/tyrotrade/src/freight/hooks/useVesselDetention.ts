import * as React from "react";
import { getDataverseClient } from "@/freight/lib/dataverse";
import { readCache, writeCache } from "@/freight/lib/storage/entityCache";
import {
  fetchVesselDetentionInvoices,
  type DemurrageWindow,
  type DetentionInvoiceRow,
} from "@/freight/lib/dataverse/demurrage";
import { parseDetention } from "@/freight/lib/detentionNotes";
import {
  DEMURRAGE_TRADER,
  PROJECT_ENTITY_SET,
  SHIP_ENTITY_SET,
  STALE_AFTER_MS,
  SUBPROJECT_ENTITY_SET,
  buildLabelLookup,
  buildTraderLookup,
  readStr,
  useCacheFingerprint,
  type VesselDemurrageRow,
} from "@/freight/hooks/useVesselDemurrage";

/** Faturalı detention'ın önbelleği — tek anahtar, TÜM ZAMANLAR (dönem
 *  kancada uygulanır, bkz. `fetchVesselDetentionInvoices`). Hesabın kapsamı
 *  ya da matematiği değişince etiket artırılır. */
const INVOICE_CACHE = "vesselDetentionInvoices_v1";

/** Not ile faturayı "aynı detention" saymanın toleransı (USD). */
const MATCH_TOLERANCE_USD = 1;

export interface VesselDetentionRow extends VesselDemurrageRow {
  /** Satırın FATURALANMIŞ kısmı; kalanı gemi planı notundan. */
  billedUsd: number;
}

export interface VesselDetention {
  /** Satır şekli demurajınkinin AYNISI — kart iki sekmeyi tek düzenle çizer. */
  rows: VesselDetentionRow[];
  totalUsd: number;
  count: number;
  /** Gemi planı aynası hiç yüklenmediyse false — "yok" ile "bilmiyoruz" ayrı. */
  ready: boolean;
  /** Faturalı kısmın son başarılı hesabı; hiç hesaplanmadıysa null. */
  billedFetchedAt: string | null;
  billedFetching: boolean;
  billedError: string | null;
  refresh: () => void;
}

/**
 * Notun ait olduğu LİMAN tarafı ve o tarafın tarih zinciri. İlk dolu alan
 * kazanır.
 *
 * ⚠️ **NOTUN DÖNEMİ LİMAN TARİHİNDEN GELİR.** Notun faturası yok, yani
 * fişteki gibi bir tarih de yok; en yakın karşılık, tutarın doğduğu
 * limandaki olayın tarihi. Tahliye tarafı tahliye bitişi → varış, yükleme
 * tarafı yükleme bitişi → konşimento tarihi. Faturalı kısım FİŞİN tarihine
 * düşer (demurajın kuralı).
 */
const SIDES = [
  {
    field: "mserp_trydemurragereasondesc",
    dates: ["mserp_tryloadenddate", "mserp_trydeparturedatebl"],
  },
  {
    field: "mserp_trydischargedemurragedesc",
    dates: ["mserp_trydischargeenddate", "mserp_arrivaldate"],
  },
] as const;

interface Item {
  usd: number;
  date: string | null;
  billed: boolean;
}

/**
 * 🔒 Salt okunur kanca — "Gemi Demurajları" kartının DETENTION sekmesi.
 *
 * İKİ KAYNAK (2026-10-21, sahada bildirildi: 2646'nın 1.056.250 USD'lik
 * faturası — 0799351, SAMA'ya yansıtılmış — toplamda yoktu):
 *
 *   1. **Faturalı** — gider fişleri (`fetchVesselDetentionInvoices`), ağdan,
 *      6 saat önbellekte. Yansıtma elenir, iade eksi.
 *   2. **Faturasız** — gemi planının iki demuraj notu
 *      (`detentionNotes.ts`), freight aynasından, ağa çıkmadan.
 *
 * ⚠️ **AYNI DETENTION İKİ KEZ SAYILMAZ.** Operasyon notu fatura kesildikten
 * sonra da silmiyor. Ölçüldü (2026-10-21): `PRJ000002470` GENOA notu
 * "DETENTION: 1 657 287,50 USD", faturası DMESMSN003067 1.657.287,50;
 * `PRJ000002471` RHEA notu "Detention: 347,500.00 USD", faturası
 * TMESMSN000793 347.500. Toplamak 2.004.787,50 USD çift sayardı. Kural: notun
 * tutarı aynı projenin BİR faturasına ya da faturalarının TOPLAMINA
 * (±1 USD) eşitse not "faturalanmış" sayılır ve düşer; değilse faturasız
 * kalan kısım olarak eklenir (2646: not 875.000 + fatura 1.056.250).
 *
 * ⚠️ **EŞLEŞTİRME DÖNEMDEN ÖNCE.** Not liman tarihine, fatura fiş tarihine
 * düşüyor ve ikisi farklı dönemlerde olabilir; dönemle süzüp sonra
 * eşleştirmek, faturası önceki dönemde kesilmiş bir notu "faturasız" sanıp
 * ikinci kez sayardı. Faturalar bu yüzden TÜM ZAMANLAR çekilir.
 *
 * ⚠️ **KAPSAM DEMURAJ SEKMESİYLE AYNI: `TRD-FTB`**, aynı `buildTraderLookup`
 * ve aynı etiket kuralı. İki sekme aynı kartın içinde duruyor; ayrı
 * kapsamlar aynı ekranda iki farklı portföy anlatırdı.
 */
export function useVesselDetention(
  period?: DemurrageWindow | null
): VesselDetention {
  const from = period?.from ?? null;
  const to = period?.to ?? null;
  const fpShip = useCacheFingerprint(SHIP_ENTITY_SET);
  const fpProjects = useCacheFingerprint(PROJECT_ENTITY_SET);
  const fpSubProjects = useCacheFingerprint(SUBPROJECT_ENTITY_SET);
  const fpInvoices = useCacheFingerprint(INVOICE_CACHE);

  const [billedFetching, setBilledFetching] = React.useState(false);
  const [billedError, setBilledError] = React.useState<string | null>(null);

  const invoiceSnapshot = React.useMemo(() => {
    const cached = readCache<DetentionInvoiceRow>(INVOICE_CACHE);
    return {
      rows: cached?.value ?? [],
      fetchedAt: cached?.fetchedAt ?? null,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fpInvoices]);

  const runFetch = React.useCallback(async () => {
    setBilledFetching(true);
    setBilledError(null);
    try {
      const rows = await fetchVesselDetentionInvoices(getDataverseClient());
      writeCache(INVOICE_CACHE, {
        fetchedAt: new Date().toISOString(),
        value: rows,
      });
    } catch (err) {
      console.warn("[useVesselDetention] fetch failed:", err);
      setBilledError(err instanceof Error ? err.message : String(err));
    } finally {
      setBilledFetching(false);
    }
  }, []);

  // Örnek başına EN FAZLA bir otomatik hesap, önbellek bayatsa —
  // `useVesselDemurrage`ın deseni. Zamanlayıcı efekt gövdesinde durum
  // yazılmasını önlüyor; işaret istekten HEMEN ÖNCE konur.
  const autoRanRef = React.useRef(false);
  React.useEffect(() => {
    if (autoRanRef.current) return;
    const { fetchedAt } = invoiceSnapshot;
    const fresh =
      fetchedAt != null &&
      Date.now() - new Date(fetchedAt).getTime() < STALE_AFTER_MS;
    if (fresh) return;
    const id = window.setTimeout(() => {
      autoRanRef.current = true;
      void runFetch();
    }, 0);
    return () => window.clearTimeout(id);
  }, [invoiceSnapshot, runFetch]);

  const model = React.useMemo(() => {
    const shipCache = readCache<Record<string, unknown>>(SHIP_ENTITY_SET);
    return {
      ...composeDetention({
        shipRows: shipCache?.value ?? [],
        projectRows:
          readCache<Record<string, unknown>>(PROJECT_ENTITY_SET)?.value ?? [],
        subProjectRows:
          readCache<Record<string, unknown>>(SUBPROJECT_ENTITY_SET)?.value ??
          [],
        invoices: invoiceSnapshot.rows,
        from,
        to,
      }),
      ready: shipCache != null,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fpShip, fpProjects, fpSubProjects, invoiceSnapshot, from, to]);

  return {
    ...model,
    billedFetchedAt: invoiceSnapshot.fetchedAt,
    billedFetching,
    billedError,
    refresh: React.useCallback(() => void runFetch(), [runFetch]),
  };
}

/**
 * Not + fatura → satırlar. Kancanın tüm hesabı; aynadan bağımsız SAF
 * fonksiyon, ki ölçüm ekranın çağırdığı kodun KENDİSİNİ çağırabilsin.
 */
export function composeDetention(input: {
  shipRows: Record<string, unknown>[];
  projectRows: Record<string, unknown>[];
  subProjectRows: Record<string, unknown>[];
  invoices: DetentionInvoiceRow[];
  from: string | null;
  to: string | null;
}): Pick<VesselDetention, "rows" | "totalUsd" | "count"> {
  const { shipRows, invoices, from, to } = input;
  const traders = buildTraderLookup(input.projectRows, input.subProjectRows);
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

  const notesByProject = new Map<string, Item[]>();
  const skipped: string[] = [];
  for (const s of shipRows) {
    const projectNo = readStr(s, "mserp_tryshipprojid").trim();
    if (!projectNo || !inScope(projectNo)) continue;
    for (const side of SIDES) {
      const parsed = parseDetention(readStr(s, side.field));
      skipped.push(...parsed.skipped.map((m) => `${projectNo}: ${m}`));
      if (parsed.amounts.length === 0) continue;
      const date = firstLocalDate(s, side.dates);
      const list = notesByProject.get(projectNo) ?? [];
      for (const a of parsed.amounts) {
        list.push({ usd: a.usd, date, billed: false });
      }
      notesByProject.set(projectNo, list);
    }
  }
  if (skipped.length > 0) {
    // USD dışı yazılmış detention SESSİZCE düşmez (bkz. detentionNotes.ts).
    console.warn("[detention] USD dışı tutar sayılmadı:", skipped);
  }

  const billedByProject = new Map<string, Item[]>();
  for (const inv of invoices) {
    if (!inScope(inv.projectNo)) continue;
    const list = billedByProject.get(inv.projectNo) ?? [];
    // Fiş tarihi tarih-saat alanı ve gece yarısı UTC yazılıyor; ilk on
    // karakter fişin günüdür (demurajın sunucu süzgecinin okuduğu gün).
    list.push({
      usd: inv.usd,
      date: inv.date?.slice(0, 10) ?? null,
      billed: true,
    });
    billedByProject.set(inv.projectNo, list);
  }

  const rows: VesselDetentionRow[] = [];
  const matched: string[] = [];
  const projects = new Set([
    ...notesByProject.keys(),
    ...billedByProject.keys(),
  ]);
  for (const projectNo of projects) {
    const billed = billedByProject.get(projectNo) ?? [];
    const notes = dropBilledNotes(
      notesByProject.get(projectNo) ?? [],
      billed,
      (usd) => matched.push(`${projectNo}: ${usd}`)
    );
    let totalUsd = 0;
    let billedUsd = 0;
    let lineCount = 0;
    let latestDate: string | null = null;
    for (const it of [...billed, ...notes]) {
      if (!inWindow(it.date, from, to)) continue;
      totalUsd += it.usd;
      if (it.billed) billedUsd += it.usd;
      lineCount += 1;
      if (it.date && (!latestDate || it.date > latestDate)) {
        latestDate = it.date;
      }
    }
    if (!(totalUsd > 0)) continue;
    rows.push({
      projectNo,
      label: labels.get(projectNo) ?? "",
      totalUsd,
      billedUsd,
      lineCount,
      latestDate,
    });
  }
  if (matched.length > 0) {
    // Teşhis: hangi not faturasıyla eşleşip düştü.
    console.info("[detention] faturalanmış not (sayılmadı):", matched);
  }
  rows.sort((a, b) => b.totalUsd - a.totalUsd);
  return {
    rows,
    totalUsd: rows.reduce((sum, r) => sum + r.totalUsd, 0),
    count: rows.length,
  };
}

/**
 * Faturası kesilmiş notları düşürür. Önce tek tek: not, aynı projenin henüz
 * eşleşmemiş BİR faturasına eşitse ikisi eşleşir. Sonra toplam: kalan notun
 * tutarı kalan faturaların TOPLAMINA eşitse (detention parça parça
 * faturalanmış) o da düşer. İkisi de ±1 USD.
 */
function dropBilledNotes(
  notes: Item[],
  billed: Item[],
  onMatch: (usd: number) => void
): Item[] {
  if (notes.length === 0 || billed.length === 0) return notes;
  const free = billed.map((b) => b.usd);
  const kept: Item[] = [];
  for (const n of notes) {
    const i = free.findIndex(
      (usd) => !Number.isNaN(usd) && Math.abs(usd - n.usd) <= MATCH_TOLERANCE_USD
    );
    if (i >= 0) {
      free[i] = Number.NaN;
      onMatch(n.usd);
    } else {
      kept.push(n);
    }
  }
  const rest = free.filter((usd) => !Number.isNaN(usd));
  if (rest.length < 2) return kept;
  const restSum = rest.reduce((s, usd) => s + usd, 0);
  return kept.filter((n) => {
    if (Math.abs(n.usd - restSum) > MATCH_TOLERANCE_USD) return true;
    onMatch(n.usd);
    return false;
  });
}

/**
 * İlk dolu tarih alanını YEREL takvim gününe çevirir. D365 tarihleri UTC
 * olarak yerel gece yarısının üç saat gerisinde duruyor
 * (`2026-09-14T21:00:00Z` = 15 Eylül); ISO dizesinin ilk on karakterini
 * almak günü bir GERİ kaydırırdı.
 */
function firstLocalDate(
  s: Record<string, unknown>,
  fields: readonly string[]
): string | null {
  for (const f of fields) {
    const raw = readStr(s, f).trim();
    if (!raw) continue;
    const d = new Date(raw);
    if (Number.isNaN(d.getTime()) || d.getFullYear() < 2000) continue;
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${d.getFullYear()}-${m}-${day}`;
  }
  return null;
}

/**
 * Tarihi olmayan kalem YALNIZ "tüm zamanlar"da görünür: hangi döneme ait
 * olduğunu bilmediğimiz bir tutarı bir döneme yazmak o dönemi yanlış yapardı.
 */
function inWindow(
  date: string | null,
  from: string | null,
  to: string | null
): boolean {
  if (!from || !to) return true;
  if (!date) return false;
  return date >= from && date <= to;
}
