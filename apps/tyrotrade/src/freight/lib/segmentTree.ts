import type {
  BudgetPnlSegment,
  PnlSegmentGroup,
  RealizedPnlSegment,
} from "@/freight/data/pnlExports";

/**
 * Bütçe × Gerçekleşen detayının segment ağacı: ara toplam taşıyan segment
 * (bugün yalnız `Trading Co.`) altında üyeleri.
 *
 * - Ara toplam VERİDE DURMAZ, burada çocuklarından toplanır: `segments`
 *   yalnız yaprakları taşıyor ve ayın konsolidesi Σ(segments). Grup satırı
 *   bir görünüm; altındaki satırlarla çelişemez, genel toplamı değiştirmez.
 * - Üyelik KODDA YAZILI DEĞİL: aktarımın `segmentGroups` alanı, sunumun
 *   `Monthly P&L` kolon düzeninden ve `Budget!Segment` eşlemesinden
 *   türüyor, build script'inde ara toplamla sınanıyor (tutmazsa ÖLÜR).
 *   Bütçe ile gerçekleşen aynı listeyi kullanır; bir tabloda olmayan üye
 *   (gerçekleşende `EM Operations`) sessizce atlanır.
 * - Parent'ın kendi adı çocuk listesinde: sunumda son geçiş dağıtılmamış
 *   KALAN ve aynı adla altta çizilir.
 * - İki üyeden azsa grup çizilmez (olmayan bir kırılımı vaat etmesin).
 */
export type SegNode<T> = {
  label: string;
  /** Yaprakta kaydın kendisi, grupta çocukların toplamı. */
  value: T;
  /** Grup değilse BOŞ — `length > 0` "bu bir grup" demektir. */
  children: readonly { label: string; value: T }[];
};

export function buildSegTree<T extends { segment: string }>(
  segs: readonly T[],
  groups: readonly PnlSegmentGroup[] | null | undefined,
  sum: (rows: readonly T[]) => T,
): SegNode<T>[] {
  const nodes: SegNode<T>[] = segs.map((sg) => ({
    label: sg.segment,
    value: sg,
    children: [],
  }));
  if (!groups?.length) return nodes;

  const taken = new Set<string>();
  for (const g of groups) {
    // ⚠️ Sıra SUNUMUN KOLON SIRASI (script'ten geliyor), alfabetik DEĞİL:
    // raporu sayfayla yan yana koyan kişi soldan sağa karşılaştırıyor.
    const members = g.children
      .map((name) => segs.find((sg) => sg.segment === name))
      .filter((sg): sg is T => sg !== undefined && !taken.has(sg.segment));
    if (members.length < 2) continue;
    const at = nodes.findIndex((n) => n.label === g.parent);
    if (at < 0) continue; // kalan satırı o ayda yoksa grubun yeri de yok
    for (const m of members) taken.add(m.segment);
    nodes[at] = {
      label: g.parent,
      value: sum(members),
      children: members.map((m) => ({ label: m.segment, value: m })),
    };
  }
  // Üyeler ÜST kademeden düşer — grup satırı onların yerini aldı. Kalmaları
  // aynı rakamı iki kademede birden basmak olurdu.
  return nodes.filter((n) => n.children.length > 0 || !taken.has(n.label));
}

/** Gerçekleşen grubun ara toplamı — ölçü ölçü toplanır; `segment` parent'ın
 *  adını taşır (grup satırının kimliği). */
export function sumRealizedSegs(rows: readonly RealizedPnlSegment[]): RealizedPnlSegment {
  return rows.reduce(
    (a, r) => ({
      segment: a.segment,
      qtyTons: a.qtyTons + r.qtyTons,
      revenueUsd: a.revenueUsd + r.revenueUsd,
      plUsd: a.plUsd + r.plUsd,
      fixCostUsd: a.fixCostUsd + r.fixCostUsd,
      ebitdaUsd: a.ebitdaUsd + r.ebitdaUsd,
      netPlUsd: a.netPlUsd + r.netPlUsd,
    }),
    {
      segment: rows[0]?.segment ?? "",
      qtyTons: 0, revenueUsd: 0, plUsd: 0, fixCostUsd: 0, ebitdaUsd: 0,
      netPlUsd: 0,
    },
  );
}

/** Bütçe grubunun ara toplamı — aynı kural, üç ölçü. Bütçe segmentleri de
 *  yaprak: Σ(segment) ayın konsolidesine eşit, yani grup ayın toplamını
 *  değiştirmez. */
export function sumBudgetSegs(rows: readonly BudgetPnlSegment[]): BudgetPnlSegment {
  return rows.reduce(
    (a, r) => ({
      segment: a.segment,
      budgetAmountUsd: a.budgetAmountUsd + r.budgetAmountUsd,
      budgetQtyTons: a.budgetQtyTons + r.budgetQtyTons,
      netPlUsd: a.netPlUsd + r.netPlUsd,
    }),
    { segment: rows[0]?.segment ?? "", budgetAmountUsd: 0, budgetQtyTons: 0, netPlUsd: 0 },
  );
}
