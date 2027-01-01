import * as React from "react";

export function centerHue(name: string): number {
  let h = 0;
  for (let i = 0; i < name.length; i += 1) h = (h * 31 + name.charCodeAt(i)) % 360;
  return h;
}

export function CenterChip({ name }: { name: string }) {
  const words = name.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const mono =
    words.length >= 2
      ? (words[0][0] + words[1][0]).toUpperCase()
      : name.replace(/[^\p{L}\p{N}]/gu, "").slice(0, 2).toUpperCase();
  return (
    <span
      aria-hidden
      style={
        {
          "--h": String(centerHue(name)),
          color: "oklch(var(--chip-l) var(--chip-c) var(--h))",
          background:
            "color-mix(in oklab, oklch(var(--chip-l) var(--chip-c) var(--h)) var(--chip-bg), transparent)",
        } as React.CSSProperties
      }
      className="grid size-7 shrink-0 place-items-center rounded-lg text-[0.65625rem] font-bold tracking-[0.02em]"
    >
      {mono}
    </span>
  );
}

