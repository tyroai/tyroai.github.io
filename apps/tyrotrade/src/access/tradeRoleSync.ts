import { dvApi } from "@/lib/dataverse";
import { DATAVERSE_URL } from "@/lib/msal";
import { normalizeUpn } from "@/access/securityTable";
import { tradeCall } from "@/lib/tradeApi";

/**
 * Güvenlik sayfası ↔ tyro'deki Trade rolleri. Yetki tablosunda satırı olan kişi "tyro Trade User"
 * alır (yoksa tabloyu okuyamaz, uygulamaya giremez); tam yönetici ayrıca "tyro Trade Admin" alır.
 * Satır silinince ikisi, tam yöneticilik kalkınca Admin geri alınır.
 *
 * Atamayı sayfayı kullanan yönetici yapar: "tyro Trade Admin" rolünde `prvAssignRole` var. Dataverse
 * yalnız kişinin kendi yetkilerini aşmayan rolü vermesine izin verir. Kişi tyro'de kullanıcı değilse
 * (ortamın güvenlik grubunda yok) rol verilemez; hata çağırana döner, sayfa uyarı gösterir.
 *
 * Canlıda iş ara serviste (`api/lib/securityOps.js` › `roleSync`, yönetici adına OBO): tarayıcı
 * paketi ve ağ Dataverse sistem tablosu adlarını taşımasın. Aşağıdaki doğrudan yol yalnız geliştirmede
 * (`npm run dev`, ara servis yok) çalışır; canlı derlemede ölü kod olarak düşer.
 */

export const TRADE_USER_ROLE = "tyro Trade User";
export const TRADE_ADMIN_ROLE = "tyro Trade Admin";

type Rows = { value?: Record<string, unknown>[] } | null;

const roleIds = new Map<string, string>();

async function roleId(name: string): Promise<string> {
  const hit = roleIds.get(name);
  if (hit) return hit;
  const data = (await dvApi(
    `/roles?$select=roleid&$filter=name eq '${name}' and _parentroleid_value eq null&$top=1`,
  )) as Rows;
  const id = data?.value?.[0]?.roleid;
  if (!id) throw new Error(`rol bulunamadı: ${name}`);
  roleIds.set(name, String(id));
  return String(id);
}

async function userId(upn: string): Promise<string | null> {
  const key = normalizeUpn(upn).replace(/'/g, "''");
  const data = (await dvApi(
    `/systemusers?$select=systemuserid&$filter=domainname eq '${key}' and isdisabled eq false&$top=1`,
  )) as Rows;
  const id = data?.value?.[0]?.systemuserid;
  return id ? String(id) : null;
}

async function hasRole(uid: string, rid: string): Promise<boolean> {
  const data = (await dvApi(
    `/systemusers(${uid})/systemuserroles_association?$select=roleid&$filter=roleid eq ${rid}`,
  )) as Rows;
  return (data?.value?.length ?? 0) > 0;
}

export interface RoleChange {
  role: string;
  on: boolean;
}

/** Rolü istenen duruma getirir; gerçekten değiştiyse değişikliği döner (sayfa bildirimi için). */
async function setRole(uid: string, role: string, on: boolean): Promise<RoleChange | null> {
  const rid = await roleId(role);
  if ((await hasRole(uid, rid)) === on) return null;
  if (on) {
    await dvApi(`/systemusers(${uid})/systemuserroles_association/$ref`, {
      method: "POST",
      body: JSON.stringify({ "@odata.id": `${DATAVERSE_URL}/api/data/v9.2/roles(${rid})` }),
    });
  } else {
    await dvApi(`/systemusers(${uid})/systemuserroles_association(${rid})/$ref`, { method: "DELETE" });
  }
  return { role, on };
}

/**
 * Kişinin Trade rollerini yetki tablosundaki durumuna getirir. `member`: tabloda satırı var mı;
 * `admin`: tam yönetici mi. Kişi tyro'de yoksa: satır siliniyorsa yapılacak bir şey yok, değilse hata.
 * Döner: gerçekten değişen roller (değişmeyen boş liste).
 */
export async function syncTradeRoles(
  upn: string,
  state: { member: boolean; admin: boolean },
): Promise<RoleChange[]> {
  if (import.meta.env.DEV) return syncDirect(upn, state);
  const out = (await tradeCall("roleSync", {
    method: "POST",
    body: { upn: normalizeUpn(upn), member: state.member, admin: state.member && state.admin },
  })) as { changes?: RoleChange[] } | null;
  return out?.changes ?? [];
}

async function syncDirect(upn: string, state: { member: boolean; admin: boolean }): Promise<RoleChange[]> {
  const uid = await userId(upn);
  if (!uid) {
    if (!state.member) return [];
    throw new Error(`tyro'de etkin kullanıcı yok: ${normalizeUpn(upn)}`);
  }
  const user = await setRole(uid, TRADE_USER_ROLE, state.member);
  const admin = await setRole(uid, TRADE_ADMIN_ROLE, state.member && state.admin);
  return [user, admin].filter((c): c is RoleChange => c !== null);
}
