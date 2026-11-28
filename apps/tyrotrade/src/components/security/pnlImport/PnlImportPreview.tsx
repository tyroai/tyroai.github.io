import { HugeiconsIcon } from "@hugeicons/react";
import Alert02Icon from "@hugeicons/core-free-icons/Alert02Icon";
import { getDateNameLocale } from "@/lib/numberLocale";
import { useLocale } from "@/hooks/useLocale";
import type { RowDiff } from "@/freight/lib/pnl/pnlDiff";
import type { PreparedImport } from "@/freight/lib/pnl/pnlImportRun";

/**
 * İçe aktarmanın önizlemesi: hangi dosya, hangi ay, neyin yerine geçtiği ve iki tabloda kaç satırın
 * ekleneceği / değişeceği / silineceği. Okuyucunun yazdığı günlük (uyarılar dahil) kapalı bir
 * blokta durur — "neden bu rakam" sorusunun tek kaynağı o.
 */

function Counts({ label, diff }: { label: string; diff: RowDiff<unknown> }) {
  const { t } = useLocale();
  const cells: [string, number, string][] = [
    ["create", diff.create.length, "text-pl-pos"],
    ["update", diff.update.length, "text-foreground"],
    ["remove", diff.remove.length, "text-pl-neg"],
    ["unchanged", diff.unchanged, "text-muted-foreground"],
  ];
  return (
    <div className="flex flex-col gap-1">
      <p className="text-[0.75rem] font-semibold text-foreground">{label}</p>
      <div className="grid grid-cols-4 gap-1.5">
        {cells.map(([k, n, ink]) => (
          <div key={k} className="rounded-md bg-foreground/[0.04] px-2 py-1.5">
            <p className={`text-[0.9375rem] font-semibold tabular-nums ${n ? ink : "text-muted-foreground"}`}>{n}</p>
            <p className="text-[0.65625rem] text-muted-foreground">{t(`pnl.import.preview.${k}`)}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function PnlImportPreview({
  prep,
  changed,
  onApply,
  onCancel,
}: {
  prep: PreparedImport;
  changed: boolean;
  onApply: () => void;
  onCancel: () => void;
}) {
  const { t } = useLocale();
  const month = prep.reportMonth
    ? new Intl.DateTimeFormat(getDateNameLocale(), { month: "long", year: "numeric" }).format(
        new Date(Number(prep.reportMonth.slice(0, 4)), Number(prep.reportMonth.slice(5, 7)) - 1, 1),
      )
    : null;
  const facts: [string, string][] = [
    [t("pnl.import.preview.file"), prep.name],
    [t("pnl.import.preview.kind"), t(`pnl.import.kind.${prep.kind}`)],
    ...(month ? ([[t("pnl.import.preview.month"), month]] as [string, string][]) : []),
    ...prep.replaces.map((r) => [t("pnl.import.preview.replaces"), r.name] as [string, string]),
    [t("pnl.import.preview.sources"), String(prep.sourceCount)],
  ];
  return (
    <div className="flex flex-col gap-3">
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-[0.75rem]">
        {facts.map(([k, v], i) => (
          <div key={i} className="contents">
            <dt className="text-muted-foreground">{k}</dt>
            <dd className="text-foreground [overflow-wrap:anywhere]">{v}</dd>
          </div>
        ))}
      </dl>
      <Counts label={t("pnl.import.preview.months")} diff={prep.months} />
      <Counts label={t("pnl.import.preview.lines")} diff={prep.lines} />
      {!changed && <p className="text-[0.75rem] text-muted-foreground">{t("pnl.import.preview.none")}</p>}
      {prep.largeDelete && (
        <p role="alert" className="flex items-start gap-2 rounded-lg bg-warning/[0.12] px-3 py-2 text-[0.75rem] leading-relaxed">
          <HugeiconsIcon icon={Alert02Icon} className="mt-0.5 size-4 shrink-0 text-warning" strokeWidth={2} />
          {t("pnl.import.preview.largeDelete")}
        </p>
      )}
      {prep.log && (
        <details className="text-[0.6875rem] text-muted-foreground">
          <summary className="cursor-pointer">{t("pnl.import.log")}</summary>
          <pre className="mt-1 max-h-48 overflow-auto whitespace-pre-wrap">{prep.log}</pre>
        </details>
      )}
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="h-9 rounded-lg border border-border px-3.5 text-[0.8125rem] font-semibold outline-none hover:bg-foreground/[0.04] focus-visible:ring-2 focus-visible:ring-brand/40"
        >
          {t("pnl.import.again")}
        </button>
        <button
          type="button"
          onClick={onApply}
          className="h-9 rounded-lg bg-foreground px-3.5 text-[0.8125rem] font-semibold text-background outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-brand/40"
        >
          {t("pnl.import.apply")}
        </button>
      </div>
    </div>
  );
}
