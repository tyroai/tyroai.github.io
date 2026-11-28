import { tradeCall } from "@/lib/tradeApi";
import { dvApi } from "@/lib/dataverse";
import {
  SECURITY_COLUMNS,
  SECURITY_SET,
  normalizeUpn,
  parseSecurityRow,
  securityBody,
  type SecurityRow,
} from "@/access/securityTable";

/**
 * `tyro_TradeUserSecurity` tablosuyla konuşan TEK dosya. Okuma tyro Trade User rolüyle,
 * yazma yalnız "tyroTrade Security Admin" rolündekilere açık — o kural SUNUCUDA; buradaki
 * arayüz kapısı yalnız düğmeleri gizler.
 */

const SELECT = SECURITY_COLUMNS.join(",");

/** OData metin sabitinde tek tırnak iki tırnakla kaçırılır. */
function quote(value: string): string {
  return value.replace(/'/g, "''");
}

/** Dataverse yanıtının değer dizisi (`dvApi` JS olduğu için tipi burada daraltılır). */
function valuesOf(data: unknown): Record<string, unknown>[] {
  const value = (data as { value?: unknown } | null)?.value;
  return Array.isArray(value) ? (value as Record<string, unknown>[]) : [];
}

/** Oturumun satırı; yoksa `null` ("tabloda yok" — hata değil). */
export async function fetchSecurityRowFor(upn: string, force = false): Promise<SecurityRow | null> {
  const key = quote(normalizeUpn(upn));
  if (!key) return null;
  // Canlıda açılış verisinden (görevli, tek istek; kişi kendi satırını alır — `bootstrapClient.js`).
  if (!import.meta.env.DEV) {
    const { loadBootstrap } = await import("@/lib/bootstrapClient");
    const { row } = (await loadBootstrap(force)) as { row: Record<string, unknown> | null };
    return row ? parseSecurityRow(row) : null;
  }
  const data = await dvApi(
    `/${SECURITY_SET}?$select=${SELECT}&$filter=tyro_useremail eq '${key}'&$top=1`,
  );
  const row = valuesOf(data)[0];
  return row ? parseSecurityRow(row) : null;
}

/** Bütün satırlar, adrese göre sıralı (Güvenlik sayfası). Tablo kişi başına tek satır, 5000'e yaklaşmaz. */
export async function fetchSecurityRows(): Promise<SecurityRow[]> {
  const data = await dvApi(`/${SECURITY_SET}?$select=${SELECT}&$orderby=tyro_useremail asc`);
  return valuesOf(data).map(parseSecurityRow);
}

/** Yeni satır. Aynı adres zaten varsa sunucu (alternate key) reddeder. */
export async function createSecurityRow(row: SecurityRow): Promise<SecurityRow> {
  const created = await dvApi(`/${SECURITY_SET}?$select=${SELECT}`, {
    method: "POST",
    body: JSON.stringify({ tyro_useremail: normalizeUpn(row.upn), ...securityBody(row) }),
    headers: { Prefer: "return=representation" },
  });
  return parseSecurityRow(created as Record<string, unknown>);
}

/** Bayrak ve listeleri yazar; adres değişmez (kimlik bir kez verilir). */
export async function updateSecurityRow(row: SecurityRow): Promise<SecurityRow> {
  const updated = await dvApi(`/${SECURITY_SET}(${row.id})?$select=${SELECT}`, {
    method: "PATCH",
    body: JSON.stringify(securityBody(row)),
    headers: { Prefer: "return=representation" },
  });
  return updated ? parseSecurityRow(updated as Record<string, unknown>) : row;
}

export async function deleteSecurityRow(id: string): Promise<void> {
  await dvApi(`/${SECURITY_SET}(${id})`, { method: "DELETE" });
}

/**
 * Adres → görünen ad, tyro ortamının kullanıcı tablosundan (tyro Trade User rolü `systemuser` okur).
 * Bulunamayan adres haritada yer almaz.
 */
export async function fetchUserNames(upns: readonly string[]): Promise<Map<string, string>> {
  const list = [...new Set(upns.map(normalizeUpn).filter(Boolean))];
  if (list.length === 0) return new Map();
  // Canlıda ara servisten (`securityOps.js` › `userNames`, kişi adına): sistem tablosu adı ağda görünmez.
  if (!import.meta.env.DEV) {
    const out = (await tradeCall("userNames", { method: "POST", body: { upns: list } })) as {
      names?: Record<string, string>;
    } | null;
    return new Map(Object.entries(out?.names ?? {}));
  }
  return fetchUserNamesDirect(list);
}

async function fetchUserNamesDirect(list: string[]): Promise<Map<string, string>> {
  const names = new Map<string, string>();
  for (let i = 0; i < list.length; i += 40) {
    const chunk = list.slice(i, i + 40);
    const filter = chunk.map((u) => `domainname eq '${quote(u)}'`).join(" or ");
    const data = await dvApi(`/systemusers?$select=fullname,domainname&$filter=${filter}`);
    for (const r of valuesOf(data)) {
      const upn = normalizeUpn(r.domainname as string);
      if (upn && r.fullname) names.set(upn, String(r.fullname));
    }
  }
  return names;
}
