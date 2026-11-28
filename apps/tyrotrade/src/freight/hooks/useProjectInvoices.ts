import * as React from "react";
import { getDataverseClient } from "@/freight/lib/dataverse";
import { readCache, writeCache } from "@/freight/lib/storage/entityCache";
import { SALES_COLUMNS } from "@/freight/lib/dataverse/columnOrder";
import { projectInvoiceRows, type InvoiceResult } from "@/freight/lib/dataverse/v2/projectInvoices";
import {
  fetchFlaggedOrderKeys,
  getFinancingSalesIdSet,
  salesIntercompanyFilter,
} from "@/freight/lib/dataverse/refreshAll";
import {
  PURCHASE_SIDE,
  SALES_SIDE,
  internalHalfOrderIds,
} from "@/freight/lib/dataverse/intercompanyPairs";

const ENTITY_SET = "mserp_tryaicustinvoicetransentities";

export interface UseProjectInvoicesReturn {
  /** Invoice rows for the current project. */
  invoices: Record<string, unknown>[];
  /** True while a fresh fetch is in flight. */
  isFetching: boolean;
  /** ISO timestamp of the most recent fetch (or null on first mount). */
  fetchedAt: string | null;
}

/**
 * 🔒 Read-only — fetch invoice transactions for one project on demand.
 *
 * Behaviour:
 *   - Triggers a fresh `listAll` server-side filter every time the
 *     `projectNo` changes.
 *   - Stores results into the shared `tyro:dv:mserp_tryaicustinvoicetrans…`
 *     cache slot. Defensive client-side filter on `mserp_etgtryprojid`
 *     ensures we only return rows for the current project even if the
 *     cache was just overwritten by a different project.
 *   - Returns the cached rows synchronously plus an `isFetching` flag the
 *     UI can use to show a spinner while a refresh is in flight.
 */
/**
 * Uçuşta olan istekler — proje numarasına göre.
 *
 * Bu kanca sağ panelde İKİ kart tarafından birden çağrılıyor
 * (`CommoditySalesCard` ve `BudgetSalesCard`, ikisi de aynı `selected`
 * projeyle çiziliyor). Her örnek kendi isteğini attığı için tek bir proje
 * tıklaması Dataverse'e AYNI sorguyu iki kez gönderiyordu; ikisi de aynı
 * önbellek kutusuna yazıyordu, yani ikinci istek hiçbir şey eklemiyordu.
 *
 * Burada yapılan tek şey İSTEK BİRLEŞTİRME: aynı proje için bir istek zaten
 * uçuyorsa ikinci çağıran ona katılır. Tazelik davranışı DEĞİŞMEZ — her yeni
 * proje seçimi hâlâ taze bir çekim yapar; önbellekten servis edilen bir yol
 * eklenmedi, çünkü bunlar fatura tutarları ve bayat göstermek sessiz bir
 * yanlışlık olurdu.
 */
const inflight = new Map<string, Promise<InvoiceResult>>();

function fetchProjectInvoices(projectNo: string): Promise<InvoiceResult> {
  const running = inflight.get(projectNo);
  if (running) return running;

  // Yeni fatura satırı entity'si önce; düşerse aşağıdaki eski sorgu.
  const request = projectInvoiceRows(projectNo, "sales", legacyProjectInvoices).finally(() => {
    inflight.delete(projectNo);
  });

  inflight.set(projectNo, request);
  return request;
}

function legacyProjectInvoices(projectNo: string): Promise<InvoiceResult> {
  return (async () => {
    const client = getDataverseClient();
    // F&O virtual entities reject `not In(...)` (405) so financing
    // sales IDs are stripped CLIENT-SIDE in the useMemo below.
    // Server-side filter only carries project + intercompany terms.
    const [result, flaggedPurch] = await Promise.all([
      client.listAll<Record<string, unknown>>(ENTITY_SET, {
        $filter: `mserp_etgtryprojid eq '${projectNo}' and (${salesIntercompanyFilter([projectNo])})`,
        $select: SALES_COLUMNS.join(","),
        $orderby: "mserp_invoicedate desc",
        $count: true,
      }),
      // Eşleşme alınamazsa kural uygulanmaz (eski davranış).
      fetchFlaggedOrderKeys(client, PURCHASE_SIDE, [projectNo]).catch(
        () => new Set<string>()
      ),
    ]);
    // Grup içi transferin işaretsiz satış yarısı (`intercompanyPairs.ts`).
    const internal = internalHalfOrderIds(
      result.value, SALES_SIDE, flaggedPurch, "mserp_lineamount"
    );
    const value = result.value.filter(
      (r) => !internal.has(String(r.mserp_salesid ?? ""))
    );
    const dropped = result.value.length - value.length;
    const totalCount =
      result.totalCount === undefined ? undefined : result.totalCount - dropped;
    return { value, totalCount };
  })();
}

export function useProjectInvoices(
  projectNo: string | null | undefined
): UseProjectInvoicesReturn {
  const [isFetching, setIsFetching] = React.useState(false);
  // A bumped counter forces the `useMemo` below to re-read the cache once
  // the fetch completes (cache writes don't fire `storage` events for the
  // same tab that wrote them).
  const [refreshTick, setRefreshTick] = React.useState(0);

  React.useEffect(() => {
    if (!projectNo) return;
    let cancelled = false;
    setIsFetching(true);
    fetchProjectInvoices(projectNo)
      .then((result) => {
        // Önbelleğe YAZMA, terk edilmiş bir seçimde yapılmaz. Bu kutu tek
        // ve paylaşımlı: kullanıcı A projesinden B'ye geçtiyse ve A'nın
        // cevabı sonra gelirse, yazmak B'nin satırlarını A'nınkilerle ezer
        // ve B'nin kartı boşalırdı (okuma tarafı projeye göre süzüyor).
        // İstek birleştirilmiş olabilir ama karar HER ÇAĞIRANIN kendisinin.
        if (cancelled) return;
        writeCache(ENTITY_SET, {
          fetchedAt: new Date().toISOString(),
          value: result.value,
          totalCount: result.totalCount,
        });
        setRefreshTick((n) => n + 1);
      })
      .catch((err) => {
        // eslint-disable-next-line no-console
        console.warn(
          `[useProjectInvoices] fetch failed for ${projectNo}:`,
          err
        );
      })
      .finally(() => {
        if (!cancelled) setIsFetching(false);
      });
    return () => {
      cancelled = true;
    };
  }, [projectNo]);

  return React.useMemo(() => {
    const cached = readCache<Record<string, unknown>>(ENTITY_SET);
    const all = cached?.value ?? [];
    if (!projectNo) {
      return { invoices: [], isFetching, fetchedAt: cached?.fetchedAt ?? null };
    }
    // Defensive client-side narrow to the current project (cache may
    // hold rows from a previously-selected project that haven't been
    // overwritten yet).
    const projectRows = all.filter(
      (r) => r["mserp_etgtryprojid"] === projectNo
    );
    // Strip financing-order rows. F&O can't filter these server-side
    // (no `not In`, no salesid → header navigation), so the cached
    // `tyro:dv:financingSalesIds` ID set is the source of truth and
    // we apply it here, lazily on every render.
    const financingSet = getFinancingSalesIdSet();
    const filtered =
      financingSet.size > 0
        ? projectRows.filter(
            (r) => !financingSet.has(String(r["mserp_salesid"] ?? ""))
          )
        : projectRows;
    return {
      invoices: filtered,
      isFetching,
      fetchedAt: cached?.fetchedAt ?? null,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectNo, isFetching, refreshTick]);
}
