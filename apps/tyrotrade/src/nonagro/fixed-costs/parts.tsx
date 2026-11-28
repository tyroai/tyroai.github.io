import * as React from "react";
import { formatNumber } from "@/freight/lib/format";
import type { PnlAmounts } from "@/freight/lib/selectors/fixedCostsPnl";
import { barParts, centerCode, statusOf, type LedgerNote } from "./model";
import { useEfcLocale } from "./strings";

/** Kullanım çubuğu: dolu kısım gerçekleşen, taralı kısım planlanan; bütçe yoksa zemin taralı. */
export function UsageBar({ amounts, scale }: { amounts: PnlAmounts; scale?: number }) {
  const b = barParts(amounts, scale);
  return (
    <div className="efc-bar" data-usage="" data-none={b.none || undefined} aria-hidden="true">
      <i className="efc-bar-act" data-bad={b.over || undefined} style={{ width: `${b.actual}%` }} />
      {b.projected > 0 && <i className="efc-bar-prj" style={{ left: `${b.actual}%`, width: `${b.projected}%` }} />}
    </div>
  );
}

export function StatusTag({ amounts, hasActivity }: { amounts: PnlAmounts; hasActivity?: boolean }) {
  const { t } = useEfcLocale();
  const status = statusOf(amounts, hasActivity);
  return (
    <span className="efc-tag" data-s={status}>
      {t(`efc.status.${status}`)}
    </span>
  );
}

export function CenterCode({ name }: { name: string }) {
  return (
    <span className="efc-code" aria-hidden="true">
      {centerCode(name)}
    </span>
  );
}

/** Fark: negatif muhasebe parantezinde ve kırmızı, pozitif yeşil. */
export function Signed({ value, format = formatNumber }: { value: number; format?: (n: number) => string }) {
  return (
    <span className={`efc-num ${value < 0 ? "efc-neg" : value > 0 ? "efc-pos" : "efc-mut"}`}>
      {value < 0 ? `(${format(-value)})` : format(value)}
    </span>
  );
}

/** Uygulamanın kendi küresi (kullanıcının seçtiği görünümle); başlıktaki küreyle aynı tembel parça. */
const BrandOrb = React.lazy(async () => {
  const mod = await import("@/components/brand/BrandOrb");
  return { default: mod.BrandOrb as React.ComponentType<{ surface: string; state: string; size: number }> };
});

/** TYRO notu: ekrandaki rakamlardan üretilen özet; başında TYRO'nun küresi durur. */
export function TyroSay({ note, children }: { note?: LedgerNote | null; children?: React.ReactNode }) {
  const { t } = useEfcLocale();
  if (!note && !children) return null;
  return (
    <div className="efc-tyro">
      <span className="efc-orb" aria-hidden="true">
        <React.Suspense fallback={null}>
          <BrandOrb surface="chat" state="idle" size={24} />
        </React.Suspense>
      </span>
      <div>
        {note && (
          <>
            <b>{t(note.title.key, note.title.vars)}.</b> {note.body.map((p) => t(p.key, p.vars)).join(" ")}
          </>
        )}
        {children}
      </div>
    </div>
  );
}
