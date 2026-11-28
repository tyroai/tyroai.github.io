import { composeProjects } from "@/freight/lib/dataverse/composeProjects";
import { PROJECT_CACHE_SETS as SETS_MAP } from "@/freight/hooks/useRealProjects";
import {
  cacheFingerprint,
  readCache,
} from "@/freight/lib/storage/entityCache";
import type { Project } from "@/freight/lib/dataverse/entities";

/**
 * Sohbetteki referans seçicisinin okuduğu sefer verisi — MODÜL düzeyinde
 * memolanmış.
 *
 * Neden `useRealProjects` çağrılmıyor: o kancanın memo'su HOOK ÖRNEĞİ
 * başına. Referans paneli her kapanışta unmount oluyor, dolayısıyla her
 * "/" basışı `composeProjects`'i sıfırdan koşturuyordu — 850 proje, liman
 * çözümü, koridorlar ve kur tablosu. Menü açmak bir hesap turu kadar
 * pahalı olmamalı.
 *
 * Girdi kümesi `useRealProjects` ile BİREBİR aynı olmak zorunda; oradaki
 * satırlar değişirse burası da değişmeli. İkisi aynı önbelleği aynı
 * argümanlarla aynı fonksiyona veriyor, yani sonuç da aynı — ayrı bir
 * türetme DEĞİL, aynı türetmenin paylaşılan bir örneği.
 *
 * Anahtar önbelleğin kendi parmak izi: Projeler sayfasından yenileme
 * yapıldığı anda düşer ve bir sonraki açılışta yeniden hesaplanır.
 */

export interface FreightReferenceData {
  projects: Project[];
  isEmpty: boolean;
  fetchedAt: { projects: string | null; ship: string | null };
}

const SETS = [
  SETS_MAP.projects,
  SETS_MAP.subProject,
  SETS_MAP.ship,
  SETS_MAP.lines,
  SETS_MAP.estimatedExpenseAggregate,
  SETS_MAP.salesAggregate,
  SETS_MAP.purchaseAggregate,
];

let memo: { key: string; value: FreightReferenceData } | null = null;

export function freightReferenceData(): FreightReferenceData {
  const key = SETS.map((set) => cacheFingerprint(set)).join("|");
  if (memo && memo.key === key) return memo.value;

  const projC = readCache<Record<string, unknown>>(SETS_MAP.projects);
  const subProjC = readCache<Record<string, unknown>>(SETS_MAP.subProject);
  const shipC = readCache<Record<string, unknown>>(SETS_MAP.ship);
  const linesC = readCache<Record<string, unknown>>(SETS_MAP.lines);
  const expAggC = readCache<Record<string, unknown>>(
    SETS_MAP.estimatedExpenseAggregate
  );
  const salesAggC = readCache<Record<string, unknown>>(
    SETS_MAP.salesAggregate
  );
  const purchaseAggC = readCache<Record<string, unknown>>(
    SETS_MAP.purchaseAggregate
  );

  const fetchedAt = {
    projects: projC?.fetchedAt ?? null,
    ship: shipC?.fetchedAt ?? null,
  };

  const value: FreightReferenceData =
    !projC || projC.value.length === 0
      ? { projects: [], isEmpty: true, fetchedAt }
      : {
          projects: composeProjects({
            projectRows: projC.value,
            shipRows: shipC?.value ?? [],
            lineRows: linesC?.value ?? [],
            expenseAggregateRows: expAggC?.value ?? [],
            salesAggregateRows: salesAggC?.value ?? [],
            purchaseAggregateRows: purchaseAggC?.value ?? [],
            subProjectRows: subProjC?.value ?? [],
          }).projects,
          isEmpty: false,
          fetchedAt,
        };

  // Çözülemeyen liman uyarısı BİLİNÇLİ olarak burada loglanmaz:
  // `useRealProjects` onu zaten bir kez yazıyor ve aynı listeyi ikinci bir
  // yerden yazmak konsolu kirletirdi.
  memo = { key, value };
  return value;
}
