import * as React from "react";
import { startRefreshToast } from "@/lib/refreshToast";

export interface RefreshSource {
  label: string;
  fetching: boolean;
  error: string | null;
  ratio?: number;
  rows?: number;
}

type Translate = (key: string, fallback?: string) => string;
type Toast = ReturnType<typeof startRefreshToast>;

export function useRefreshFeedback(sources: RefreshSource[], t: Translate) {
  const run = React.useRef<{ toast: Toast; started: number; begun: boolean } | null>(null);

  const start = React.useCallback(
    (trigger: () => void) => {
      if (run.current) return;
      run.current = { toast: startRefreshToast({ title: t("fc.refresh.loading", "Sabit Giderler yenileniyor…") }), started: Date.now(), begun: false };
      trigger();
    },
    [t],
  );

  React.useEffect(() => {
    const r = run.current;
    if (!r) return;
    const active = sources.filter((s) => s.fetching);
    if (!r.begun) {
      if (active.length) r.begun = true;
      else if (Date.now() - r.started < 3000) return;
    }
    if (active.length) {
      const cur = active[0];
      const pct =
        cur.ratio != null && cur.ratio > 0
          ? ` · ${t("fc.refresh.percent", "%{p}").replace("{p}", String(Math.round(cur.ratio * 100)))}`
          : "";
      const finished = sources.length - active.length;
      const running = active.reduce((sum, s) => sum + Math.min(1, Math.max(0, s.ratio ?? 0)), 0);
      r.toast.progress({
        label: `${cur.label}${pct}`,
        step: finished + 1,
        totalSteps: sources.length,
        fraction: Math.min(0.99, (finished + running) / sources.length),
      });
      return;
    }
    run.current = null;
    const failed = sources.find((s) => s.error);
    if (failed) {
      r.toast.error({ title: t("fc.refresh.failed", "Sabit Giderler yenilenemedi"), detail: `${failed.label}: ${failed.error}` });
      return;
    }
    const rows = sources.reduce((n, s) => n + (s.rows ?? 0), 0);
    r.toast.success({
      title: t("fc.refresh.done", "Sabit Giderler güncellendi"),
      detail: t("fc.refresh.doneDetail", "{rows} satır · {seconds} sn")
        .replace("{rows}", rows.toLocaleString())
        .replace("{seconds}", ((Date.now() - r.started) / 1000).toFixed(1)),
    });
  });

  return start;
}
