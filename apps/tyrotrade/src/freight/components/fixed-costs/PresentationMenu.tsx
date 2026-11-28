import { HugeiconsIcon } from "@hugeicons/react";
import Download02Icon from "@hugeicons/core-free-icons/Download02Icon";
import PresentationBarChart02Icon from "@hugeicons/core-free-icons/PresentationBarChart02Icon";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useLocale } from "@/hooks/useLocale";
import { cn } from "@/lib/utils";

/**
 * Menü öğesinin minyatürü: HTML için kâğıt rapor sayfası, PPTX için slayt destesi. Saf CSS ve
 * token; palette ve temada kendiliğinden boyanır. `group-focus/dropdown-menu-item` hem hover'ı
 * hem klavyeyi kapsar. `--brand-soft` bilerek kullanılmaz (koyu temada bazı paletlerde siyaha düşer).
 */
function ArtifactMini({ kind }: { kind: "html" | "pptx" }) {
  return (
    <span
      aria-hidden
      className="relative grid h-[5.25rem] place-items-center overflow-hidden rounded-lg bg-foreground/[0.045] transition-colors duration-150 group-focus/dropdown-menu-item:bg-brand/[0.09]"
    >
      {kind === "html" ? (
        <span className="flex aspect-[3/4] w-10 flex-col overflow-hidden rounded-[0.1875rem] bg-background shadow-sm ring-1 ring-foreground/15 transition-transform duration-200 ease-out will-change-transform group-focus/dropdown-menu-item:-translate-y-0.5 group-focus/dropdown-menu-item:-rotate-2 group-focus/dropdown-menu-item:shadow-md motion-reduce:transition-none motion-reduce:group-focus/dropdown-menu-item:translate-y-0 motion-reduce:group-focus/dropdown-menu-item:rotate-0">
          <span className="h-1.5 w-full shrink-0 bg-[linear-gradient(90deg,var(--brand-from),var(--brand-via),var(--brand-to))]" />
          <span className="flex flex-1 flex-col gap-[0.1875rem] p-1">
            <span className="h-[0.1875rem] w-3/4 rounded-full bg-foreground/45" />
            <span className="h-0.5 w-full rounded-full bg-foreground/20" />
            <span className="h-0.5 w-5/6 rounded-full bg-foreground/20" />
            <span className="mt-auto overflow-hidden rounded-[0.125rem] ring-1 ring-foreground/20">
              <span className="block h-1 w-full bg-brand/30" />
              <span className="block h-[0.1875rem] w-full border-t border-foreground/15" />
              <span className="block h-[0.1875rem] w-full border-t border-foreground/15" />
              <span className="block h-[0.1875rem] w-full border-t border-foreground/15" />
            </span>
          </span>
        </span>
      ) : (
        <span className="relative">
          <span className="absolute inset-0 rotate-[5deg] rounded-[0.1875rem] bg-background ring-1 ring-foreground/10 transition-transform duration-200 ease-out group-focus/dropdown-menu-item:rotate-[8deg] motion-reduce:transition-none motion-reduce:group-focus/dropdown-menu-item:rotate-[5deg]" />
          <span className="absolute inset-0 rotate-[2.5deg] rounded-[0.1875rem] bg-background ring-1 ring-foreground/10 transition-transform duration-200 ease-out group-focus/dropdown-menu-item:rotate-[4deg] motion-reduce:transition-none motion-reduce:group-focus/dropdown-menu-item:rotate-[2.5deg]" />
          <span className="relative flex aspect-video w-14 flex-col overflow-hidden rounded-[0.1875rem] bg-background p-1 shadow-sm ring-1 ring-foreground/15 transition-transform duration-200 ease-out will-change-transform group-focus/dropdown-menu-item:-translate-y-0.5 group-focus/dropdown-menu-item:shadow-md motion-reduce:transition-none motion-reduce:group-focus/dropdown-menu-item:translate-y-0">
            <span className="h-[0.1875rem] w-2/3 rounded-full bg-foreground/45" />
            <span className="mt-auto flex h-4 items-end gap-[0.1875rem]">
              <span className="flex h-full items-end gap-[0.125rem]">
                <span className="h-[55%] w-[0.1875rem] rounded-t-[0.0625rem] bg-[var(--brand-from)]" />
                <span className="h-[40%] w-[0.1875rem] rounded-t-[0.0625rem] bg-[var(--brand-to)]" />
              </span>
              <span className="flex h-full items-end gap-[0.125rem]">
                <span className="h-[85%] w-[0.1875rem] rounded-t-[0.0625rem] bg-[var(--brand-from)]" />
                <span className="h-full w-[0.1875rem] rounded-t-[0.0625rem] bg-[var(--brand-to)]" />
              </span>
              <span className="flex h-full items-end gap-[0.125rem]">
                <span className="h-[65%] w-[0.1875rem] rounded-t-[0.0625rem] bg-[var(--brand-from)]" />
                <span className="h-[50%] w-[0.1875rem] rounded-t-[0.0625rem] bg-[var(--brand-to)]" />
              </span>
            </span>
          </span>
        </span>
      )}
    </span>
  );
}

/**
 * Sunum indirme menüsü: tek düğme, iki taşıyıcı (HTML rapor, PowerPoint). Düğme iş sürerken
 * kilitlidir (ikinci tık aynı sorguları yeniden başlatırdı); ilerlemeyi uygulamanın toastu söyler.
 */
export function PresentationMenu({ busy, onPick }: { busy: boolean; onPick: (kind: "html" | "pptx") => void }) {
  const { t, locale } = useLocale();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          disabled={busy}
          aria-busy={busy}
          title={t("fc.pres.title")}
          aria-label={t("fc.pres.title")}
          className={cn(
            "inline-flex h-9 shrink-0 items-center gap-2 self-center justify-center rounded-full border border-foreground/[0.12] px-3.5",
            "whitespace-nowrap text-[0.8125rem] font-medium text-foreground transition-colors",
            "hover:bg-foreground/[0.05] active:scale-[0.98]",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
            busy && "cursor-progress opacity-70 hover:bg-transparent active:scale-100",
          )}
        >
          <HugeiconsIcon
            icon={PresentationBarChart02Icon}
            size={15}
            strokeWidth={2}
            className="text-brand"
          />
          <span lang={locale} className="hidden sm:inline">
            {t("fc.pres.button")}
          </span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} className="w-[21.25rem] p-2.5">
        <DropdownMenuLabel
          inset={false}
          lang={locale}
          className="flex items-center justify-start gap-1.5 px-0.5 pb-2 pt-0 text-[0.65625rem] font-semibold uppercase tracking-[0.08em] text-muted-foreground"
        >
          <HugeiconsIcon
            icon={Download02Icon}
            className="size-3.5 shrink-0 text-brand"
            strokeWidth={2}
          />
          {t("fc.pres.menuLabel")}
        </DropdownMenuLabel>
        <div className="grid grid-cols-2 gap-2.5">
          <DropdownMenuItem
            inset={false}
            onSelect={() => onPick("html")}
            className="cursor-pointer w-full flex-col items-stretch gap-2 rounded-xl border border-foreground/10 bg-foreground/[0.02] p-2 transition-colors duration-150 focus:border-brand/40 focus:bg-brand/[0.05] focus:ring-1 focus:ring-brand/25"
          >
            <ArtifactMini kind="html" />
            <span
              lang={locale}
              className="block w-full truncate whitespace-nowrap px-0.5 text-center text-[0.75rem] font-medium leading-none tracking-[-0.01em]"
            >
              {t("fc.pres.optionHtml")}
            </span>
          </DropdownMenuItem>
          <DropdownMenuItem
            inset={false}
            onSelect={() => onPick("pptx")}
            className="cursor-pointer w-full flex-col items-stretch gap-2 rounded-xl border border-foreground/10 bg-foreground/[0.02] p-2 transition-colors duration-150 focus:border-brand/40 focus:bg-brand/[0.05] focus:ring-1 focus:ring-brand/25"
          >
            <ArtifactMini kind="pptx" />
            <span
              lang={locale}
              className="block w-full truncate whitespace-nowrap px-0.5 text-center text-[0.75rem] font-medium leading-none tracking-[-0.01em]"
            >
              {t("fc.pres.optionPptx")}
            </span>
          </DropdownMenuItem>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
