import * as React from "react";
import { Check, ChevronsUpDown, X } from "@/freight/icons";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export type MultiSelectOption =
  | string
  | { value: string; label: string; keywords?: string[]; sub?: string };

interface MultiSelectComboboxProps {
  options: ReadonlyArray<MultiSelectOption>;
  selected: Set<string>;
  onChange: (next: Set<string>) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  accent: { solid: string; ring: string; tint: string };
  className?: string;
  triggerClassName?: string;
  maxListHeight?: number;
  compact?: boolean;
  triggerAriaLabelledBy?: string;
  leadingIcon?: React.ReactNode;
  raised?: boolean;
}

const RAISED_SHADOW =
  "0 4px 12px -4px color-mix(in oklab, var(--foreground) 18%, transparent), inset 0 1px 0 0 var(--spec-highlight)";

function normalizeOption(o: MultiSelectOption): {
  value: string;
  label: string;
  keywords?: string[];
  sub?: string;
} {
  return typeof o === "string" ? { value: o, label: o } : o;
}

export function MultiSelectCombobox({
  options,
  selected,
  onChange,
  placeholder = "Hepsi",
  searchPlaceholder = "Ara…",
  emptyText = "Sonuç bulunamadı",
  accent,
  className,
  triggerClassName,
  maxListHeight = 240,
  compact = false,
  triggerAriaLabelledBy,
  leadingIcon,
  raised = false,
}: MultiSelectComboboxProps) {
  const [open, setOpen] = React.useState(false);

  function toggle(value: string) {
    const next = new Set(selected);
    if (next.has(value)) next.delete(value);
    else next.add(value);
    onChange(next);
  }

  function clearAll() {
    onChange(new Set());
  }

  const count = selected.size;
  const hasSelection = count > 0;

  const labelByValue = React.useMemo(() => {
    const m = new Map<string, string>();
    for (const o of options) {
      const n = normalizeOption(o);
      m.set(n.value, n.label);
    }
    return m;
  }, [options]);

  return (
    <div className={className}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-haspopup="listbox"
            aria-expanded={open}
            aria-labelledby={triggerAriaLabelledBy}
            className={cn(
              "w-full border bg-card text-left text-[0.84375rem] leading-tight",
              "flex items-center gap-1.5",
              "transition-colors hover:bg-foreground/[0.02]",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              compact
                ? "h-9 rounded-full px-3 py-1 flex-nowrap overflow-hidden"
                : "rounded-lg min-h-10 px-3 py-2 flex-wrap",
              hasSelection
                ? "border-foreground/20"
                :
                  raised
                  ? "border-transparent"
                  : "border-input",
              triggerClassName
            )}
            style={
              hasSelection
                ? {
                    borderColor: accent.ring,
                    boxShadow: raised
                      ? `0 0 0 1px ${accent.ring}, ${RAISED_SHADOW}`
                      : `0 0 0 1px ${accent.ring}`,
                  }
                : raised
                  ? { boxShadow: RAISED_SHADOW }
                  : undefined
            }
          >
            {leadingIcon && (
              <span className="shrink-0 grid place-items-center">
                {leadingIcon}
              </span>
            )}
            {hasSelection ? (
              compact ? (
                <>
                  <span
                    className="inline-flex items-center gap-1 pl-2 pr-1 py-0.5 rounded-md text-[0.71875rem] font-semibold min-w-0 max-w-[8.75rem]"
                    style={{
                      backgroundColor: accent.tint,
                      color: accent.solid,
                      boxShadow: `inset 0 0 0 1px ${accent.ring}`,
                    }}
                  >
                    <span className="truncate">
                      {labelByValue.get([...selected][0]) ?? [...selected][0]}
                    </span>
                    <X
                      className="size-3 shrink-0 opacity-70 hover:opacity-100 cursor-pointer"
                      onClick={(e: React.MouseEvent) => {
                        e.stopPropagation();
                        toggle([...selected][0]);
                      }}
                    />
                  </span>
                  {count > 1 && (
                    <span
                      className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[0.71875rem] font-bold tabular-nums shrink-0"
                      style={{
                        backgroundColor: accent.solid,
                        color: "var(--background)",
                      }}
                    >
                      +{count - 1}
                    </span>
                  )}
                </>
              ) : (
                <>
                  {
}
                  {[...selected].slice(0, 4).map((v) => (
                    <span
                      key={v}
                      className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-[0.75rem] font-semibold max-w-[13.75rem]"
                      style={{
                        backgroundColor: accent.tint,
                        color: accent.solid,
                        boxShadow: `inset 0 0 0 1px ${accent.ring}`,
                      }}
                    >
                      <span className="truncate">{labelByValue.get(v) ?? v}</span>
                      <X
                        className="size-3 shrink-0 opacity-70 hover:opacity-100 cursor-pointer"
                        onClick={(e: React.MouseEvent) => {
                          e.stopPropagation();
                          toggle(v);
                        }}
                      />
                    </span>
                  ))}
                  {selected.size > 4 && (
                    <span
                      className="inline-flex items-center px-2 py-1 rounded-md text-[0.75rem] font-bold tabular-nums"
                      style={{
                        backgroundColor: accent.solid,
                        color: "var(--background)",
                      }}
                    >
                      +{selected.size - 4}
                    </span>
                  )}
                </>
              )
            ) : (
              <span className="text-muted-foreground/80 truncate">
                {placeholder}
              </span>
            )}
            <ChevronsUpDown className="ml-auto size-4 shrink-0 opacity-60" />
          </button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          sideOffset={4}
          className="p-0 w-[var(--radix-popover-trigger-width)] min-w-[17.5rem]"
        >
          <Command shouldFilter>
            <CommandInput placeholder={searchPlaceholder} className="no-ios-zoom text-[0.8125rem]" />
            <CommandList style={{ maxHeight: maxListHeight }}>
              <CommandEmpty>{emptyText}</CommandEmpty>
              <CommandGroup>
                {options.map((opt) => {
                  const n = normalizeOption(opt);
                  const isSelected = selected.has(n.value);
                  return (
                    <CommandItem
                      key={n.value}
                      value={n.value}
                      keywords={n.keywords}
                      onSelect={() => toggle(n.value)}
                      className="cursor-pointer px-2.5 py-2 text-[0.8125rem] gap-2.5"
                    >
                      <span
                        className="size-[1.125rem] rounded-[0.3125rem] grid place-items-center shrink-0 transition-colors"
                        style={{
                          backgroundColor: isSelected ? accent.solid : "transparent",
                          boxShadow: `inset 0 0 0 1.5px ${
                            isSelected
                              ? accent.solid
                              : "color-mix(in oklab, var(--foreground) 25%, transparent)"
                          }`,
                        }}
                      >
                        {isSelected && (
                          <Check className="size-3.5 text-[var(--background)]" strokeWidth={3} />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-foreground/95 leading-tight">
                          {n.label}
                        </div>
                        {n.sub && (
                          <div className="truncate text-[0.71875rem] text-muted-foreground/80 mt-0.5 leading-tight">
                            {n.sub}
                          </div>
                        )}
                      </div>
                    </CommandItem>
                  );
                })}
              </CommandGroup>
              {hasSelection && (
                <>
                  <CommandSeparator />
                  <CommandGroup>
                    <CommandItem
                      onSelect={clearAll}
                      className="cursor-pointer text-destructive hover:text-destructive/80 px-2.5 py-2 text-[0.8125rem] gap-2"
                    >
                      <X className="size-4" />
                      <span className="font-medium">Tümünü temizle ({count})</span>
                    </CommandItem>
                  </CommandGroup>
                </>
              )}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
}
