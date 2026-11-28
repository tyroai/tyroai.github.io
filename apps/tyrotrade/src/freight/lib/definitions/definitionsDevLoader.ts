import { once } from "./definitionsLoader";
import type { Definitions } from "./definitionsTable";

/**
 * Yerel geliştirme (MSAL'sız, girişsiz): test anlık görüntüsü. Bu modül YALNIZ `import.meta.env.DEV`
 * dalından içe aktarılır (`useAccess`); üretim derlemesinde dal düşer, görüntü pakete girmez —
 * paket taramasıyla doğrulanır (`docs/features/tanimlar.md`).
 */
export function loadDevDefinitions(): Promise<void> {
  return once(async () => {
    const mod = await import("../../../../tests/fixtures/trade-definitions.json");
    return (mod.default ?? mod) as Definitions;
  }, false);
}
