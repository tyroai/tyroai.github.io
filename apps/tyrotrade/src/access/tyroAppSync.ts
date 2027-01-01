import { dvApi } from "@/lib/dataverse";
import { normalizeUpn } from "@/access/securityTable";


const SET = "tyro_authorizedapps";
export const TRADE_APPS = ["tyroTrade", "tyroTrader"] as const;

interface TyroRow {
  id: string;
  apps: string[];
}

const isTrade = (app: string) => TRADE_APPS.some((t) => t.toLowerCase() === app.trim().toLowerCase());

async function findTyroRow(upn: string): Promise<TyroRow | null> {
  const key = normalizeUpn(upn).replace(/'/g, "''");
  const data = (await dvApi(
    `/${SET}?$select=tyro_authorizedappid,tyro_apps&$filter=tyro_useremail eq '${key}'&$top=1`,
  )) as { value?: Record<string, unknown>[] } | null;
  const r = data?.value?.[0];
  if (!r) return null;
  const apps = String(r.tyro_apps ?? "")
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean);
  return { id: String(r.tyro_authorizedappid), apps };
}

export async function grantTyroTradeApps(upn: string): Promise<void> {
  const row = await findTyroRow(upn);
  if (!row) {
    await dvApi(`/${SET}`, {
      method: "POST",
      body: JSON.stringify({ tyro_useremail: normalizeUpn(upn), tyro_apps: TRADE_APPS.join(";") }),
    });
    return;
  }
  const missing = TRADE_APPS.filter((t) => !row.apps.some((a) => a.toLowerCase() === t.toLowerCase()));
  if (!missing.length) return;
  await dvApi(`/${SET}(${row.id})`, {
    method: "PATCH",
    body: JSON.stringify({ tyro_apps: [...row.apps, ...missing].join(";") }),
  });
}

export async function revokeTyroTradeApps(upn: string): Promise<void> {
  const row = await findTyroRow(upn);
  if (!row) return;
  const rest = row.apps.filter((a) => !isTrade(a));
  if (!rest.length) {
    await dvApi(`/${SET}(${row.id})`, { method: "DELETE" });
    return;
  }
  if (rest.length === row.apps.length) return;
  await dvApi(`/${SET}(${row.id})`, {
    method: "PATCH",
    body: JSON.stringify({ tyro_apps: rest.join(";") }),
  });
}
