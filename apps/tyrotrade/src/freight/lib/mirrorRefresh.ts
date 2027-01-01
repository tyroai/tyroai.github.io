import { ENTITY_SETS } from "@/freight/lib/dataverse/refreshAll";
import { refreshStepLabel } from "@/freight/lib/dataverse/refreshStepLabels";
import { listCacheSnapshots } from "@/freight/lib/storage/entityCache";
import { startRefreshToast } from "@/lib/refreshToast";
import { refreshErrorToastProps } from "@/freight/lib/dataverseErrorExplain";


export const AUTO_REFRESH_FLAG_KEY = "tyrotrade-freight-autorefresh-v3";

export const MIRROR_FRESH_MS = 60 * 60 * 1000;

export const CORE_SETS = [ENTITY_SETS.projects, ENTITY_SETS.ship, ENTITY_SETS.lines];

export function coreMirrorFetchedAt(): string | null {
  const stamps = new Map(listCacheSnapshots().map((s) => [s.entitySet, s.fetchedAt]));
  let oldest: string | null = null;
  let oldestMs = Infinity;
  for (const set of CORE_SETS) {
    const at = stamps.get(set);
    if (!at) return null;
    const parsed = Date.parse(at);
    if (!Number.isFinite(parsed)) return null;
    if (parsed < oldestMs) {
      oldestMs = parsed;
      oldest = at;
    }
  }
  return oldest;
}

type Translate = (key: string, vars?: Record<string, unknown>) => string;

let running: Promise<void> | null = null;

export function isMirrorRefreshRunning(): boolean {
  return running != null;
}

const AUTO_RETRY_GAP_MS = 10 * 60 * 1000;
let lastAutoAt = 0;

export function autoRefreshIfStale(t: Translate, now: number = Date.now()): Promise<void> | null {
  if (running) return null;
  const stamp = coreMirrorFetchedAt();
  if (!stamp) return null;
  const at = Date.parse(stamp);
  if (!Number.isFinite(at) || now - at <= MIRROR_FRESH_MS) return null;
  if (now - lastAutoAt < AUTO_RETRY_GAP_MS) return null;
  lastAutoAt = now;
  return runMirrorRefresh(t);
}

export function runMirrorRefresh(t: Translate, quiet = false): Promise<void> {
  if (running) return running;

  const refreshToast = quiet
    ? (new Proxy({}, { get: () => () => undefined }) as ReturnType<typeof startRefreshToast>)
    : startRefreshToast({ title: t("freight.autoRefresh.loading") });

  running = (async () => {
    const { refreshMirror } = await import("@/freight/lib/dataverse/v2/refreshV2");
    const result = await refreshMirror((p) =>
      refreshToast.progress({
        label: refreshStepLabel(p.label, t),
        step: p.step,
        totalSteps: p.totalSteps,
      }),
    );

    if (result.ok) {
      refreshToast.success({
        title: t("freight.autoRefresh.done"),
        detail: t("freight.autoRefresh.doneDetail")
          .replace("{count}", String(result.projectCount ?? 0))
          .replace("{seconds}", (result.durationMs / 1000).toFixed(1)),
      });
      return;
    }

    try {
      sessionStorage.removeItem(AUTO_REFRESH_FLAG_KEY);
    } catch {
    }
    refreshToast.error({
      ...refreshErrorToastProps(
        t("freight.autoRefresh.failed").replace("{label}", refreshStepLabel(result.failedStep, t)),
        result.errorMessage,
        t,
      ),
      action: {
        label: t("freight.autoRefresh.retry"),
        onClick: () => {
          void runMirrorRefresh(t);
        },
      },
    });
  })().finally(() => {
    running = null;
  });

  return running;
}
