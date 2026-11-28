import { dvApi } from "@/lib/dataverse";
import { normalizeUpn } from "@/access/securityTable";

/**
 * tyroTrade Güvenlik sayfası ↔ tyroAI'nin yetki tablosu (`tyro_authorizedapp`, tyro ortamı).
 * Yetki iki taraflı: tyroTrade'e eklenen kişi tyroAI'de de tyroTrade app'ini ve Trader ajanını
 * almalı, yoksa launcher kartı ve ajan kapalı kalır.
 *
 *   ekle  satırı varsa listeye tyroTrade + tyroTrader eklenir; yoksa YALNIZ bu ikisiyle açılır
 *   sil   listeden ikisi çıkar; geriye başka app kalmazsa satır SİLİNİR (tyro yöneticisi olsa da —
 *         kullanıcı kararı), kalırsa kişi kalan yetkileriyle devam eder
 *
 * ⚠️ `tyro_isadmin` HİÇ yazılmaz: kolon Dataverse'te kilitli (column security), tyroTrade
 * yöneticisi kimseyi tyro yöneticisi yapamaz. Yazma izni tyro'deki tyro Trade Admin rolünde.
 * Ad eşleşmesi büyük/küçük harften bağımsız. Ters yön (tyroAI'den tyroTrade'e) tyroAI'daki
 * `tradeAccessSync.js`te.
 */

const SET = "tyro_authorizedapps";
/** Katalog adları (`tyro_launcherapp.tyro_name`): tyroTrade app'i ve Trader ajanı. */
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

/** tyroTrade'e eklenen kişiye tyroAI'de tyroTrade + Trader ajanı. */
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

/** tyroTrade'den silinen kişinin tyroAI'deki tyroTrade + Trader yetkisi; başka app yoksa satır gider. */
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
