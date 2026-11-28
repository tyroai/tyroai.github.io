import * as React from "react";
import { useLocale } from "@/hooks/useLocale";
import { cn } from "@/lib/utils";

/**
 * Mobil listelerin alt toplam şeridi — ÜÇ SEKMENİN TEK MARKUP'I.
 *
 * Telefonda `tfoot` yok: kart listesinin altındaki bu şerit masaüstündeki
 * toplam satırının karşılığıdır. Üç sekme aynı bileşeni kullanır, yoksa
 * üçüncü bir varyant doğar ve biri ötekilerden farklı bir yükseklikte
 * yaşamaya başlar (aynı gerekçe `Segmented`'ın ortaklaştırılmasında da
 * yazılı).
 *
 * ⚠️ ETİKET ÇAĞIRANINDIR. Bileşen "toplam" diye bir şey varsaymaz: P&L
 * sekmesinde basılan rakam FARK'tır, toplam değil. Etiketi bileşene
 * gömmek, orada bir zamanlar olduğu gibi "TOPLAM" yazıp fark rakamı
 * basmaya geri döner.
 *
 * `children` bir yuvadır: sayfalama şeridi bandın İÇİNE düşer ki telefonda
 * iki ayrı sabit şerit üst üste binmesin.
 */
export function MobileTotalBar({
  label,
  value,
  tone,
  children,
}: {
  label: string;
  value: React.ReactNode;
  /** Rakamın mürekkebi — yalnızca fark gibi yönü olan değerlerde. */
  tone?: string;
  children?: React.ReactNode;
}) {
  const { locale } = useLocale();
  return (
    // `sticky bottom-0`: sayfa kaydığında toplam ekranda KALIR. Yoksa
    // dönemin tutarını görmek için listenin sonuna kadar inmek gerekirdi
    // — masaüstünde yapışkan `tfoot`un yaptığı işin telefondaki karşılığı.
    <div className="sticky bottom-0 z-10 shrink-0 border-t border-[var(--plane-line)] bg-[var(--plane-2)]">
      <div className="flex items-center justify-between gap-2 px-4 py-2.5">
        <span
          lang={locale}
          className="min-w-0 truncate text-[0.625rem] font-bold uppercase tracking-[0.14em] text-foreground/[0.55]"
        >
          {label}
        </span>
        <span className={cn("shrink-0 text-[0.9375rem] font-bold tabular-nums text-foreground", tone)}>
          {value}
        </span>
      </div>
      {children}
    </div>
  );
}
