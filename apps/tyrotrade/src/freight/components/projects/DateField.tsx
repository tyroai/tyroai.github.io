import * as React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import Calendar03Icon from "@hugeicons/core-free-icons/Calendar03Icon";
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarMonthGrid } from "@/components/common/CalendarMonthGrid";
import { useLocale } from "@/hooks/useLocale";
import { formatDocDate } from "@/freight/lib/paymentStatus";
import { cn } from "@/lib/utils";

/**
 * Tek tarih seçici.
 *
 * Yerini aldığı `<input type="date">` işi görüyordu ama işletim sisteminin
 * kutusuydu: her platformda başka türlü, temayı tanımıyor ve masaüstünde
 * küçük bir takvim ikonuna nişan almayı gerektiriyordu. Uygulamada zaten
 * `CalendarMonthGrid` var (header takvimi ve Sabit Giderler dönem seçici onu
 * kullanıyor); aynı ızgarayı burada da kullanmak hem tutarlı hem bakımsız.
 *
 * Tarih ISO `YYYY-MM-DD` olarak taşınır — depolama biçimi bu. Gösterim
 * `formatDocDate` ile `dd.MM.yyyy`, yani uygulamanın her dilde kullandığı
 * tek tarih düzeni (bkz. CLAUDE.md).
 */

/** ISO → yerel Date (saat dilimi kaymadan). `new Date("2026-04-28")` UTC
 *  olarak ayrıştırılır ve negatif offsetlerde bir gün geri kayar. */
function fromIso(iso: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

function toIso(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function DateField({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (iso: string) => void;
  placeholder?: string;
}) {
  const { t } = useLocale();
  const [open, setOpen] = React.useState(false);
  const selected = fromIso(value);
  const [visibleMonth, setVisibleMonth] = React.useState<Date>(() => selected ?? new Date());

  function step(direction: number) {
    setVisibleMonth((m) => new Date(m.getFullYear(), m.getMonth() + direction, 1));
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            "flex w-full items-center gap-2 rounded-lg border border-input bg-background px-2 py-1 text-left text-[0.78125rem] outline-none transition",
            "hover:border-input focus-visible:ring-2 focus-visible:ring-brand/30",
            open && "ring-2 ring-brand/30"
          )}
        >
          <HugeiconsIcon icon={Calendar03Icon} className="size-3.5 shrink-0 text-muted-foreground" strokeWidth={1.8} />
          <span className={cn("min-w-0 flex-1 truncate tabular-nums", !value && "text-muted-foreground/70")}>
            {value ? formatDocDate(value) : (placeholder ?? t("proj.edit.pickDate"))}
          </span>
          {value && (
            // Temizleme tetikleyicinin İÇİNDE: takvimi açıp ayrıca "temizle"
            // aramak, boşaltmak isteyen için gereksiz bir adım.
            <span
              role="button"
              tabIndex={-1}
              aria-label={t("proj.edit.clearDate")}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onChange("");
              }}
              className="grid size-5 shrink-0 place-items-center rounded-md text-muted-foreground/60 transition hover:bg-accent hover:text-foreground"
            >
              <HugeiconsIcon icon={Cancel01Icon} className="size-3" strokeWidth={2.2} />
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" sideOffset={6} className="w-auto p-0">
        <CalendarMonthGrid
          visibleMonth={visibleMonth}
          onPrev={() => step(-1)}
          onNext={() => step(1)}
          selectedDay={selected}
          onSelectDay={(d: Date) => {
            onChange(toIso(d));
            setVisibleMonth(d);
            setOpen(false);
          }}
          markedDays={undefined}
          collapsed={false}
          // Bu iki alan JSX bileşeninde zorunlu ama tek tarih seçiminde
          // karşılığı yok: katlanacak bir ajanda ve başlık eylemi burada
          // gösterilmiyor.
          onToggleCollapsed={undefined}
          actions={null}
        />
      </PopoverContent>
    </Popover>
  );
}
