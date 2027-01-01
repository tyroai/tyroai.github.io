import * as React from "react";
import { useTradeDesign } from "@/hooks/useTradeDesign";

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

export function useEfcView(energy: boolean): [boolean, EfcView, (next: EfcView) => void] {
  const on = useTradeDesign() === "new" || energy;
  const view = React.useSyncExternalStore(subscribe, read, () => DEFAULT);
  const setView = React.useCallback((next: EfcView) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
    }
    window.dispatchEvent(new Event(EVENT));
  }, []);
  return [on, view, setView];
}
