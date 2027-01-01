import { dvApi } from "@/lib/dataverse";
import { getDefinitionsLoaderState, setDefinitionsStatus } from "./definitionsStatus";
import { applyCheckedDefinitions, fetchDefinitionRows, parseDefinitions, type Definitions } from "./definitionsTable";


let inflight: Promise<void> | null = null;

async function loadFrom(source: () => Promise<Definitions>): Promise<void> {
  setDefinitionsStatus({ status: "loading", error: null });
  try {
    applyCheckedDefinitions(await source());
    setDefinitionsStatus({ status: "ready", error: null });
  } catch (err) {
    setDefinitionsStatus({ status: "error", error: err instanceof Error ? err : new Error(String(err)) });
  }
}

export function once(source: () => Promise<Definitions>, force: boolean): Promise<void> {
  if (!force && (getDefinitionsLoaderState().status === "ready" || inflight)) return inflight ?? Promise.resolve();
  inflight = loadFrom(source).finally(() => {
    inflight = null;
  });
  return inflight;
}

async function fromBootstrap(force: boolean) {
  const { loadBootstrap } = await import("@/lib/bootstrapClient");
  const { definitions } = (await loadBootstrap(force)) as { definitions: Record<string, unknown[]> | null };
  if (!definitions) throw new Error("definitions: no access");
  return parseDefinitions(
    await fetchDefinitionRows(async (path) => ({ value: definitions[path.slice(1).split("?")[0]] })),
  );
}

const fromTyro = async () => parseDefinitions(await fetchDefinitionRows((p) => dvApi(p)));

export async function loadDefinitions(force = false): Promise<void> {
  if (import.meta.env.DEV) return once(fromTyro, force);
  if (!force && getDefinitionsLoaderState().status !== "ready" && !inflight && (await applyCachedDefinitions())) {
    void fromBootstrap(false)
      .then((d) => applyCheckedDefinitions(d))
      .catch(() => {});
    return;
  }
  return once(() => fromBootstrap(force), force);
}

async function applyCachedDefinitions(): Promise<boolean> {
  const { readBootCache } = await import("@/lib/bootstrapClient");
  const cached = (readBootCache() as { definitions?: Record<string, unknown[]> } | null)?.definitions;
  if (!cached) return false;
  try {
    applyCheckedDefinitions(
      parseDefinitions(await fetchDefinitionRows(async (path) => ({ value: cached[path.slice(1).split("?")[0]] }))),
    );
    setDefinitionsStatus({ status: "ready", error: null });
    return true;
  } catch {
    return false;
  }
}

export async function refreshDefinitions(): Promise<void> {
  applyCheckedDefinitions(await fromTyro());
  setDefinitionsStatus({ status: "ready", error: null });
}
