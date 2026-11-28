import * as React from "react";

/**
 * tyroEnergy Vessel Ops'un görünümü: Gözetleme (varsayılan) ya da Harita. Kişinin seçimi tarayıcıda
 * kalır ve sonraki açılışta aynı görünüm gelir; kaldırılan "Çalışma alanı" kayıtlıysa Gözetleme açılır.
 * Varsayılan depoya yazılmaz ("seçmedim" ile "seçtim" ayrı kalsın).
 */
export type EvoView = "watch" | "map";

const VIEW_KEY = "tyrotrade-nonagro-vessels-view-v1";
const EVENT = "tyrotrade:energy-vessels-view";
const VIEWS: readonly EvoView[] = ["watch", "map"];

function readKey<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
  try {
    const v = window.localStorage.getItem(key);
    return v && (allowed as readonly string[]).includes(v) ? (v as T) : fallback;
  } catch {
    return fallback;
  }
}

function subscribe(callback: () => void) {
  window.addEventListener(EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

function usePersisted<T extends string>(key: string, allowed: readonly T[], fallback: T): [T, (next: T) => void] {
  const read = React.useCallback(() => readKey(key, allowed, fallback), [key, allowed, fallback]);
  const value = React.useSyncExternalStore(subscribe, read, () => fallback);
  const set = React.useCallback(
    (next: T) => {
      try {
        window.localStorage.setItem(key, next);
      } catch {
        // Depolama kapalı: seçim bu oturumda kalmaz, görünüm varsayılana döner.
      }
      // Aynı sekmedeki tüketici `storage` olayını görmez; uygulama içi olay şart.
      window.dispatchEvent(new Event(EVENT));
    },
    [key],
  );
  return [value, set];
}

export function useEvoView(): [EvoView, (next: EvoView) => void] {
  return usePersisted(VIEW_KEY, VIEWS, "watch");
}
