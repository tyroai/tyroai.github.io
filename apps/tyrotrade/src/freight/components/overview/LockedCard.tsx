import { HugeiconsIcon } from "@hugeicons/react";
import SquareLock02Icon from "@hugeicons/core-free-icons/SquareLock02Icon";
import { useLocale } from "@/hooks/useLocale";
import { cn } from "@/lib/utils";

/**
 * E.M Bakış'ta kişiye kapalı kartın yeri (`tyro_emcards`). Kart gizlenmez, kilitli görünür:
 * sayfa düzeni aynı kalır ve kişi orada bir kart olduğunu, yetkisinin olmadığını okur.
 */
export function LockedCard({ titleKey, className }: { titleKey: string; className?: string }) {
  const { t } = useLocale();
  return (
    <div
      className={cn(
        "flex min-h-[9rem] h-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-foreground/[0.02] p-6 text-center",
        className,
      )}
    >
      <HugeiconsIcon icon={SquareLock02Icon} size={22} strokeWidth={1.8} className="text-muted-foreground" />
      <p className="text-[0.8125rem] font-medium">{t(titleKey)}</p>
      <p className="text-[0.75rem] text-muted-foreground">{t("dash.locked.body")}</p>
    </div>
  );
}
