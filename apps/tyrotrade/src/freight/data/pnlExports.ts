// K&Z kartının aylık rakamlarının TİPLERİ. Rakamların kendisi Dataverse'te (`tyro_TradePnlMonth`,
// tyro ortamı); uygulama giriş yapmış kullanıcının belirteciyle okur, pakete rakam girmez.
// Okuma ve birleştirme: `src/freight/lib/pnl/pnlStore.ts` ← `pnlRows.ts` ← Dataverse.
// Üretim: Güvenlik sayfasındaki "PnL içe aktar" düğmesi (`scripts/pnl_data.py`, tarayıcıda Pyodide).
//
// Mali yıl Temmuz–Haziran: '25-26' = Tem-25 … Haz-26.

/** Ayın segment satırı — konsolide ile AYNI ölçüler. */
export interface RealizedPnlSegment {
  /** Sunumdaki adıyla, çevrilmeden. */
  segment: string;
  qtyTons: number;
  revenueUsd: number;
  plUsd: number;
  fixCostUsd: number;
  ebitdaUsd: number;
  netPlUsd: number;
}

export interface RealizedPnlMonth {
  /** 'YYYY-MM'. */
  monthKey: string;
  qtyTons: number;
  revenueUsd: number;
  /** Realized P&L. */
  plUsd: number;
  /** Sabit giderler — PBI'da negatif gelir. */
  fixCostUsd: number;
  /** Realized EBITDA = P&L + FixCost. */
  ebitdaUsd: number;
  /** Trade Budget Amount Card — o ayın ticaret bütçesi. */
  tradeBudgetUsd: number;
  /**
   * Net P&L — aktarımda EBITDA'nın yanında gelen ayrı ölçü.
   *
   * YALNIZ 26-27 sayfasında var; 24-25 ve 25-26 aktarımları bu kolonu
   * hiç taşımıyor, o yüzden `null` olabilir. 0 DEĞİL: sıfır yazmak o
   * ayları "net P&L'i sıfır" gibi gösterirdi.
   */
  netPlUsd: number | null;
  /**
   * Segment kırılımı — YALNIZ sunum dosyasından üretilen aylarda.
   *
   * Power BI aktarımı segment taşımıyor, o yüzden `null` olabilir ve
   * `[]` DEĞİL: boş dizi "segmenti olmayan ay" diye okunurdu, oysa
   * doğrusu "o ay için soramadık". Detay tablosu `null` gördüğünde
   * satırı açılabilir ÇİZMİYOR — olmayan bir kırılımı vaat eden bir
   * chevron, affordansın yalan söylemesi olurdu.
   */
  segments: RealizedPnlSegment[] | null;
}

/** Bütçenin segment satırı — konsolide ile AYNI ölçüler. */
export interface BudgetPnlSegment {
  /** `Budget` sayfasının `PL Sonuç Segment` kolonundaki adıyla. */
  segment: string;
  budgetAmountUsd: number;
  budgetQtyTons: number;
  netPlUsd: number;
}

export interface BudgetPnlMonth {
  monthKey: string;
  budgetAmountUsd: number;
  budgetQtyTons: number;
  /** Bütçelenen net P&L. */
  netPlUsd: number;
  /** Power BI aktarımından gelen yıllarda `null` — bkz. `RealizedPnlSegment`. */
  segments: BudgetPnlSegment[] | null;
}

/**
 * Ara toplam taşıyan segment — `Monthly P&L`in kolon düzeninden
 * TÜRETİLİR, elle yazılmaz (bkz. build script'inde
 * `read_segment_groups`).
 *
 * ⚠️ `children` parent'ın KENDİ adını da taşır: sayfada o segment
 * İKİ KEZ geçiyor — ilki ara toplam, sonuncusu DAĞITILMAMIŞ KALAN.
 * `segments` dizisindeki kayıt KALANdır (ölçüldü: tidy `Trading Co.`
 * = `Monthly P&L!BH`, üç ondalığa kadar), yani ara toplam veride
 * DURMUYOR — ekranda çocuklardan toplanıyor. Bu sayede ayın
 * konsolidesi Σ(segments) olarak DOĞRU kalıyor ve bir grup satırı
 * eklemek onu asla iki kez saymıyor.
 */
export interface PnlSegmentGroup {
  parent: string;
  children: string[];
}

export interface PnlExportYear {
  fy: string;
  realized: RealizedPnlMonth[];
  /** Bütçe aktarımı olmayan yıllarda null (ör. 24-25). */
  budget: BudgetPnlMonth[] | null;
  /**
   * `Monthly P&L` sayfası olmayan dosyadan gelen yılda `null` —
   * "grubu soramadık", "grup yok" DEĞİL. `[]` ise sayfa okundu
   * ve ara toplam taşıyan segment BULUNAMADI.
   */
  segmentGroups: PnlSegmentGroup[] | null;
}
