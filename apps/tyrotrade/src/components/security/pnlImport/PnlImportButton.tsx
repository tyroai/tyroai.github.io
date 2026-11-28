import * as React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import DatabaseImportIcon from "@hugeicons/core-free-icons/DatabaseImportIcon";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { useAccess } from "@/hooks/useAccess";
import { useLocale } from "@/hooks/useLocale";
import { cn } from "@/lib/utils";
import { RING } from "../primitives";
import { PnlImportPanel } from "./PnlImportPanel";

/**
 * Güvenlik sayfası — "PnL içe aktar": ayın sunum Excel'inden E.M Bakış'ın K&Z verisini Dataverse'e
 * yazar (istek üzerine burada; veri yönetimi bir admin işi). YALNIZ tam yetkili adminlerde çizilir;
 * asıl kapı sunucuda (yazma "tyroTrade Security Admin" rolünde). Görünüşü "Kişi ekle"nin aynısı.
 */
export function PnlImportButton() {
  const { t } = useLocale();
  const { isAdmin } = useAccess();
  const [open, setOpen] = React.useState(false);
  if (!isAdmin) return null;
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          "inline-flex h-9 items-center gap-1.5 rounded-xl bg-foreground/[0.045] px-3 text-[0.8125rem] font-semibold text-foreground transition-colors hover:bg-foreground/[0.08] [@media(pointer:coarse)]:h-11",
          RING,
        )}
      >
        <HugeiconsIcon icon={DatabaseImportIcon} className="size-4" strokeWidth={1.8} />
        {t("pnl.import.button")}
      </button>
      <DialogContent size="md">
        {open && <PnlImportPanel onDone={() => setOpen(false)} />}
      </DialogContent>
    </Dialog>
  );
}
