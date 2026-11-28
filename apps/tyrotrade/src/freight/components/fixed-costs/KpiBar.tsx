import * as React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import ArrowDown01Icon from "@hugeicons/core-free-icons/ArrowDown01Icon";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { GlassPanel } from "@/freight/components/glass/GlassPanel";
import { useLocale } from "@/hooks/useLocale";
import { cn } from "@/lib/utils";

/**
 * KPI şeridinin TELEFON hâli: dört kart yerine tek 56px'lik çubuk.
 *
 * Ölçüldü (390×844, gerçek viewport): 2×2 ızgara 232px yiyordu ve ilk veri
 * satırına kadar olan kabuk 515px'ti — 844'lük bir ekranın %61'i. Üstelik
 * kart etiketleri o genişlikte kırpılıyordu ("HARCAMASI OLAN…", "CENTERS
 * OVER B…"): kartın etiket alanı (390−10)/2 − 32 − 36 = 122px, TR başlık
 * ~164px.
 *
 * Çubuk dönemin MANŞET rakamını taşır (sekmeye göre: toplam tutar / dönem
 * bütçesi / fark); kalan üç gösterge dokununca açılan çekmecede, tek
 * sütunda ve TAM etiketle basılır — kırpılma orada geometrik olarak
 * imkânsız (342px'lik satır).
 *
 * ⚠️ Manşet rakam ÇUBUKTA kalır, çekmecede değil: üç tablo da boş dönemde
 * mobil dala girmeden erken dönüyor, yani boş dönemde alt toplam şeridi
 * hiç çizilmiyor. Çubuk panelin DIŞINDA olduğu için rakam her durumda
 * ekranda kalır.
 *
 * Masaüstünde HİÇ mount edilmez (çağıran `md:hidden` ile sarar); ızgara
 * orada olduğu gibi durur.
 */
export function KpiBar({
  label,
  value,
  valueClass,
  moreCount,
  children,
}: {
  label: string;
  value: React.ReactNode;
  /** Manşet rakamın mürekkebi — yalnızca yönü olan değerlerde (fark). */
  valueClass?: string;
  moreCount: number;
  /** Çekmecenin içeriği — çağıranın kartları, tek sütun. */
  children: React.ReactNode;
}) {
  const { t, locale } = useLocale();
  const [open, setOpen] = React.useState(false);

  return (
    <>
      <GlassPanel tone="subtle" className="kpi-tile shrink-0 overflow-hidden p-0 md:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-haspopup="dialog"
          aria-expanded={open}
          className="flex h-14 w-full items-center gap-3 px-3.5 text-left transition active:bg-foreground/[0.04]"
        >
          <span className="min-w-0 flex-1">
            <span
              lang={locale}
              className="block truncate text-[0.625rem] font-bold uppercase tracking-[0.13em] text-foreground/[0.55]"
            >
              {label}
            </span>
            <span
              className={cn(
                "mt-0.5 block truncate text-[1.25rem] font-bold leading-none tracking-tight text-foreground",
                valueClass,
              )}
            >
              {value}
            </span>
          </span>
          <span className="flex shrink-0 items-center gap-1.5">
            <span
              lang={locale}
              className="text-[0.625rem] font-bold uppercase tracking-[0.13em] text-foreground/[0.55]"
            >
              {t("fc.kpi.more").replace("{n}", String(moreCount))}
            </span>
            <HugeiconsIcon
              icon={ArrowDown01Icon}
              className="size-3.5 text-muted-foreground"
              strokeWidth={2}
            />
          </span>
        </button>
      </GlassPanel>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom" className="max-h-[85dvh] gap-0 p-0">
          <SheetTitle className="px-4 pb-1 pt-4 text-[0.8125rem] font-semibold">
            {t("fc.kpi.open")}
          </SheetTitle>
          {/* Tek sütun: etiketler burada 342px alan buluyor ve kırpılmıyor. */}
          <div className="grid grid-cols-1 gap-2.5 overflow-y-auto overscroll-contain p-3">
            {open && children}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
