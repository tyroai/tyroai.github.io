import * as React from "react";
import { useTradeDesign } from "@/hooks/useTradeDesign";

/**
 * tyroEnergy Sabit Giderler'in görünümü: Defter ya da Liste ve ayrıntı. Kişinin seçimi tarayıcıda
 * kalır; varsayılan depoya yazılmaz ("seçmedim" ile "seçtim" ayrı kalsın).
 */
export type EfcView = "ledger" | "split";

const STORAGE_KEY = "tyrotrade-nonagro-fc-view-v1";
const EVENT = "tyrotrade:energy-fc-view";
const DEFAULT: EfcView = "ledger";

function read(): EfcView {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "split" ? "split" : DEFAULT;
  } catch {
    return DEFAULT;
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

/**
 * Yeni tasarım açık mı, hangi görünüm ve değiştirici. tyroEnergy'de her zaman açık; Trade'de
 * Profil › Görünüm'deki tasarım seçimine bağlı (`useTradeDesign`, eski tasarım karşılaştırma için).
 */
export function useEfcView(energy: boolean): [boolean, EfcView, (next: EfcView) => void] {
  const on = useTradeDesign() === "new" || energy;
  const view = React.useSyncExternalStore(subscribe, read, () => DEFAULT);
  const setView = React.useCallback((next: EfcView) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Depolama kapalı: seçim kalıcı olmaz, görünüm varsayılanda kalır.
    }
    // Aynı sekmedeki tüketici `storage` olayını görmez; uygulama içi olay şart.
    window.dispatchEvent(new Event(EVENT));
  }, []);
  return [on, view, setView];
}
