import { cn } from "@/lib/utils";
import { useLocale } from "@/hooks/useLocale";

/**
 * Satırlar yoldayken içeriğin yerini tutan iskelet: üç satır, kolon
 * düzenine benzer çubuklar. Ortada tek "Yükleniyor" yazısı, veri gelince
 * sayfayı zıplatıyordu.
 */
export function SkeletonRows({ fill, className }: { fill?: boolean; className?: string }) {
  const { t } = useLocale();
  const widths = [["70%", "90%", "55%", "40%"], ["85%", "60%", "75%", "40%"], ["60%", "80%", "65%", "40%"]];
  return (
    <div
      role="status"
      aria-label={t("dm.loading")}
      className={cn("flex flex-col py-1.5", fill && "min-h-0 flex-1", className)}
    >
      {widths.map((row, r) => (
        <div
          key={r}
          className="grid grid-cols-[6rem_1.4fr_1fr_8rem] gap-6 border-b border-foreground/[0.05] px-4 py-3.5"
        >
          {row.map((w, c) => (
            <span
              key={c}
              className={cn("h-2.5 animate-pulse rounded-full bg-foreground/[0.07]", c === 3 && "justify-self-end")}
              style={{ width: w }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
