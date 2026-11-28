import type { BudgetPnlMonth, PnlExportYear, RealizedPnlMonth } from "@/freight/data/pnlExports";

/**
 * P&L kartının ve detay panelinin PAYLAŞTIĞI veri şekli.
 *
 * Kendi dosyasında, çünkü kart (`PnlExportChart`) ile panel
 * (`PnlDetailDrawer`, `PnlDetailTables`) birbirini import ediyor olurdu —
 * döngüsel bağımlılık. Tip ve iki saf fonksiyon dışında hiçbir şey içermez.
 */
export interface Point {
  monthKey: string;
  /** TAM etiket — "Tem 25". Kayıt dilidir. */
  monthLabel: string;
  /** Eksende basılan kısa etiket — yalnız ay. */
  axisLabel: string;
  /**
   * Çubuğun ÇİZİLEN gerçekleşen değeri: Net P&L varsa o, yoksa Realized P&L.
   * Ayın aktarımı yoksa `null` (çizgi kopar).
   */
  realizedPl: number | null;
  /** `realizedPl` Net P&L'den mi geldi? İpucu balonu bunu etiketler —
   *  iki farklı ölçü aynı grafikte, hangisi olduğu söylenmeli. */
  usesNetPl?: boolean;
  /** Bütçelenen aylık net P&L — o yılın bütçe aktarımı yoksa `null`. */
  budgetPl: number | null;
  realized?: RealizedPnlMonth;
  budget?: BudgetPnlMonth;
}

/** İki serinin çizgi renkleri. Kart türetir, panele PROP olarak iner —
 *  panel portalda yaşadığı için orada yeniden türetilen bir kopya palet
 *  değişiminde kart ile ayrışırdı. */
export interface SeriesColors {
  pos: string;
  budgetPos: string;
}

/**
 * Ay etiketi: "2025-07" → "Tem 25". Mali yıl Temmuz'da başladığı için yıl
 * da yazılır, yoksa Ocak'ta hangi takvim yılına geçtiğimiz kaybolur.
 *
 * KAYIT dilidir: ipucu balonu ve detay tablosunun "Ay - Yıl" kolonu bunu
 * basar. Eksenin yılı düşürebilmesinin TEK sebebi budur — yıl kaybolmuyor,
 * yer değiştiriyor. Buradan da kaldırılırsa bilgi gerçekten kaybolur.
 */
export function monthLabel(monthKey: string, locale: string): string {
  const [y, m] = monthKey.split("-");
  const d = new Date(Number(y), Number(m) - 1, 1);
  const mon = new Intl.DateTimeFormat(locale, { month: "short" }).format(d);
  return `${mon} ${y.slice(2)}`;
}

/**
 * EKSEN etiketi: yalnız ay — "Tem" (istek üzerine, 2026-08-31).
 *
 * Eksen bir ÖLÇEKtir, bir kayıt değil: 12 etiketin her birinde tekrar eden
 * yıl rakamı hiçbir ayı ötekinden ayırt ettirmiyor ama dar kartta
 * etiketleri eğik yazmaya ya da atlamaya zorluyordu (ölçüldü: "Tem 25"
 * 12 etiket için ~397px ister, "Tem" ~214px — dar yuvada iz ~534px).
 */
export function axisLabel(monthKey: string, locale: string): string {
  const [y, m] = monthKey.split("-");
  const d = new Date(Number(y), Number(m) - 1, 1);
  return new Intl.DateTimeFormat(locale, { month: "short" }).format(d);
}

/**
 * Bir mali yılın aylık noktaları, ay sırasıyla. Çubuğun gerçekleşen değeri Net P&L varsa O, yoksa
 * Realized P&L: Net P&L yalnız yeni aktarımlarda var, katı uygulansaydı eski yılların çubukları
 * boşalırdı. `usesNetPl` hangisinin çizildiğini ipucu balonuna söyler.
 */
export function buildPnlPoints(year: PnlExportYear | undefined, locale: string): Point[] {
  if (!year) return [];
  const byMonth = new Map<string, Point>();
  const at = (monthKey: string): Point => {
    let p = byMonth.get(monthKey);
    if (!p) {
      p = {
        monthKey,
        monthLabel: monthLabel(monthKey, locale),
        axisLabel: axisLabel(monthKey, locale),
        realizedPl: null,
        budgetPl: null,
      };
      byMonth.set(monthKey, p);
    }
    return p;
  };
  for (const r of year.realized) {
    const p = at(r.monthKey);
    p.realizedPl = r.netPlUsd ?? r.plUsd;
    p.usesNetPl = r.netPlUsd !== null;
    p.realized = r;
  }
  for (const b of year.budget ?? []) {
    const p = at(b.monthKey);
    p.budgetPl = b.netPlUsd;
    p.budget = b;
  }
  return [...byMonth.values()].sort((a, b) => a.monthKey.localeCompare(b.monthKey));
}

/** Yılın iki toplamı: grafiğin başlığı ve tyroEnergy Overview'daki bütçe çubuğu aynı rakamı okur. */
export function pnlTotals(points: Point[]): { realized: number; budget: number } {
  return {
    realized: points.reduce((s, p) => s + (p.realizedPl ?? 0), 0),
    budget: points.reduce((s, p) => s + (p.budgetPl ?? 0), 0),
  };
}
