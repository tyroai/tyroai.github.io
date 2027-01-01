import { cn } from "@/lib/utils";
import { useBrandAccent } from "@/freight/hooks/useBrandAccent";
import { statusTone } from "@/freight/lib/dataverse/cellFormat";

export function StatusPill({ label, className }: { label: string; className?: string }) {
  const accent = useBrandAccent();
  const open = statusTone(label) === "open";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full py-0.5 pl-2 pr-2.5 text-[0.75rem] font-semibold",
        !open && "bg-foreground/[0.06] text-muted-foreground",
        className
      )}
      style={open ? { backgroundColor: accent.tint, color: "var(--brand-ink)" } : undefined}
    >
      <span
        aria-hidden
        className={cn("size-1.5 rounded-full", !open && "bg-muted-foreground/60")}
        style={open ? { backgroundColor: accent.solid } : undefined}
      />
      {label}
    </span>
  );
}
