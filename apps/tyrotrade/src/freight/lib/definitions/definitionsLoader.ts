import { dvApi } from "@/lib/dataverse";
import { getDefinitionsLoaderState, setDefinitionsStatus } from "./definitionsStatus";
import { applyCheckedDefinitions, fetchDefinitionRows, parseDefinitions, type Definitions } from "./definitionsTable";

/**
 * Tanımları Dataverse'ten (tyro) okuyup belleğe yükler. Okuma oturumun belirteciyle (tyro Trade User rolü: Read); oturum
 * başına bir kez, uygulama kabuğu açılmadan önce (`useDefinitionsStatus` → App kapısı). Okunamazsa
 * kabuk açılmaz, yeniden dene ekranı gelir: boş listeyle hesap yapılmaz. Bu modül giriş paketinde
 * DEĞİL, kapı onu dinamik yükler (`useAccess`).
 */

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

// Canlıda açılış verisinden (görevli, tek istek, sunucuda kısa süre bellekte): yol tablo adına göre
// eşlenir. Yazmadan sonraki tazeleme (`refreshDefinitions`) doğrudan okur, eski kopya gelmesin.
async function fromBootstrap(force: boolean) {
  const { loadBootstrap } = await import("@/lib/bootstrapClient");
  const { definitions } = (await loadBootstrap(force)) as { definitions: Record<string, unknown[]> | null };
  if (!definitions) throw new Error("definitions: no access");
  return parseDefinitions(
    await fetchDefinitionRows(async (path) => ({ value: definitions[path.slice(1).split("?")[0]] })),
  );
}

const fromTyro = async () => parseDefinitions(await fetchDefinitionRows((p) => dvApi(p)));

/** Tanımları yükler; yüklüyse ya da yükleniyorsa tekrar istemez (`force` ile yeniden). */
export async function loadDefinitions(force = false): Promise<void> {
  if (import.meta.env.DEV) return once(fromTyro, force);
  // Saklı açılış verisi varsa tanımlar HEMEN uygulanır (kapı açılır), güncelleri arkadan gelir; arka
  // okuma düşerse saklı kopya kalır (`bootstrapClient.js`).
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

/**
 * Yazmadan sonra tazeleme: durum "loading"e İNMEZ (kapı kabuğu boşaltmasın), eski tanımlar yeni
 * gelene kadar yerinde kalır. Okunamazsa eski tanımlar korunur ve hata fırlar.
 */
export async function refreshDefinitions(): Promise<void> {
  applyCheckedDefinitions(await fromTyro());
  setDefinitionsStatus({ status: "ready", error: null });
}
