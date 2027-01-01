import { once } from "./definitionsLoader";
import type { Definitions } from "./definitionsTable";

export function loadDevDefinitions(): Promise<void> {
  return once(async () => {
    const mod = await import("../../../../tests/fixtures/trade-definitions.json");
    return (mod.default ?? mod) as Definitions;
  }, false);
}
