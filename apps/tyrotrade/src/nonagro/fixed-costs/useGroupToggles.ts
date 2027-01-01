import * as React from "react";
import { flipKey } from "./tree";

const EMPTY: ReadonlySet<string> = new Set();

export function useGroupToggles(searchActive: boolean): [(key: string) => boolean, (key: string) => void] {
  const [state, setState] = React.useState<{ search: boolean; keys: ReadonlySet<string> }>(() => ({
    search: searchActive,
    keys: EMPTY,
  }));
  const keys = state.search === searchActive ? state.keys : EMPTY;
  const isOpen = (key: string) => keys.has(key) !== searchActive;
  const toggle = (key: string) =>
    setState((s) => ({ search: searchActive, keys: flipKey(key)(s.search === searchActive ? s.keys : EMPTY) }));
  return [isOpen, toggle];
}
