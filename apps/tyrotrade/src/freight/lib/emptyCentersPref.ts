import * as React from "react";

export const EMPTY_ROWS_DEFAULT = true;
export const EMPTY_CENTERS_KEYS = {
  trade: "tyrotrade-fixedcosts-empty-centers-v1",
  energy: "tyrotrade-nonagro-fc-empty-centers-v1",
} as const;

const EVENT = "tyrotrade:fc-empty-centers";

export function readEmptyCenters(key: string, fallback: boolean): boolean {
  try {
    const v = window.localStorage.getItem(key);
    return v === "1" ? true : v === "0" ? false : fallback;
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

export function useShowEmptyCenters(energy: boolean): [boolean, (next: boolean) => void] {
  const key = energy ? EMPTY_CENTERS_KEYS.energy : EMPTY_CENTERS_KEYS.trade;
  const read = React.useCallback(() => readEmptyCenters(key, EMPTY_ROWS_DEFAULT), [key]);
  const value = React.useSyncExternalStore(subscribe, read, () => EMPTY_ROWS_DEFAULT);
  const set = React.useCallback(
    (next: boolean) => {
      try {
        window.localStorage.setItem(key, next ? "1" : "0");
      } catch {
      }
      window.dispatchEvent(new Event(EVENT));
    },
    [key],
  );
  return [value, set];
}
