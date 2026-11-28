import { can, resolveAccessFromRow } from "@/access/resolve";
import { buildOwnerMap } from "@/access/costCenterOwnerMap";
import {
  ALL_PERMISSIONS,
  EXPLICIT_ONLY_PERMISSIONS,
  FULL_ADMIN_EXPLICIT,
  PERMISSION_LABEL_KEY,
  ROUTE_ALSO,
  ROUTE_PERMISSION,
  type Permission,
} from "@/access/permissions";
import { AUTOMATION_ROLE, FLAG_KEYS, type SecurityRow } from "@/access/securityTable";
import { REPORT_COST_CENTER_LIST } from "@/freight/lib/dataverse/costCenters";
import { costCenterLabel } from "@/freight/data/costCenterLabels";
import {
  ADMIN_ONLY_ROUTE_IDS,
  ROUTE_LABEL_KEY,
  ROUTE_ORDER,
  type AccessAudit,
  type AuditCenter,
  type AuditPerson,
  type AuditRoute,
  type RouteAccess,
} from "@/access/auditShared";

/**
 * Güvenlik sayfasının raporu — yetki TABLOSUNUN satırlarından (`tyro_TradeUserSecurity`).
 *
 * Şekil `audit.ts`in `AccessAudit`i ile aynı: sayfanın dört merceği, Excel çıktısı ve kopyala
 * metni değişmeden okur. Fark kaynakta: kişinin yetkisi `resolveAccessFromRow` ile, yani
 * uygulamanın kapısının KENDİ kuralıyla çözülür — rapor ile kapı ayrışamaz.
 *
 * "Roller" merceği burada beş satır: dört bayrak + ekran listesi (`screens`). Bir ekranı açan
 * şey ya tam yöneticilik, ya ekran yöneticiliği ya da listedeki seçim.
 */

/** Ekran listesinin "rol" kimliği (bayraklarla aynı mercekte durur). */
export const SCREEN_LIST_ROLE = "screens";

type Translate = (key: string, fallback?: string) => string;

/** Kişinin satırından, bayrakların ve listenin "rol" gibi okunduğu hâli. */
function rolesOfRow(row: SecurityRow): string[] {
  const ids: string[] = FLAG_KEYS.filter((f) => row[f]);
  if (row.screens.length) ids.push(SCREEN_LIST_ROLE);
  if (row.isAutomationAdmin) ids.push(AUTOMATION_ROLE);
  return ids;
}

const NON_EXPLICIT: Permission[] = ALL_PERMISSIONS.filter((p) => !EXPLICIT_ONLY_PERMISSIONS.has(p));

export function buildAuditFromRows(
  rows: readonly SecurityRow[],
  names: ReadonlyMap<string, string>,
  t: Translate,
): AccessAudit {
  const roleLabel = (id: string) => t(`security.flag.${id}`, id);

  const people: AuditPerson[] = rows
    .map((row) => {
      const profile = resolveAccessFromRow(row.upn, row, names.get(row.upn));
      const roles = rolesOfRow(row).map((id) => ({ id, label: roleLabel(id) }));
      const centersRaw =
        profile.costCenters === "all" ? [] : [...profile.costCenters].map(String).sort();
      const routeAccess: RouteAccess[] = ROUTE_ORDER.map((routeId) => {
        if (ADMIN_ONLY_ROUTE_IDS.has(routeId)) {
          return { routeId, via: row.isFullAdmin ? "admin" : "none" };
        }
        const permission = ROUTE_PERMISSION[routeId];
        if (permission === undefined) return { routeId, via: "open" };
        // Ek izin isteyen rota (tyroEnergy sayfaları): o izin yoksa sayfa kapalı, bölüm izni olsa da.
        const also = ROUTE_ALSO[routeId];
        if (also !== undefined && !can(profile, also)) return { routeId, via: "none" };
        // Hak edilmiş olan önce: listedeki seçim, sonra ekran yöneticiliği, en son tam yönetici.
        if (row.screens.includes(permission)) return { routeId, via: "role", roleId: SCREEN_LIST_ROLE };
        if (row.isFullAdmin && FULL_ADMIN_EXPLICIT.has(permission)) return { routeId, via: "admin" };
        if (EXPLICIT_ONLY_PERMISSIONS.has(permission)) return { routeId, via: "none" };
        if (row.isScreenAdmin) return { routeId, via: "role", roleId: "isScreenAdmin" };
        if (row.isFullAdmin) return { routeId, via: "admin" };
        return { routeId, via: "none" };
      });
      return {
        id: row.upn,
        name: names.get(row.upn) ?? row.upn,
        upn: row.upn,
        aliases: [],
        // "Doğrulandı" = tyro ortamında bu adresle bir kullanıcı var. Yoksa tabloyu okuyamaz,
        // yani satırı olsa da uygulamaya giremez — denetimin en pahalı bulgusu.
        verified: names.has(row.upn),
        isAdmin: profile.isAdmin,
        roles,
        permissions: [...profile.permissions],
        centersRaw,
        centers: [...new Set(centersRaw.map((c) => costCenterLabel(c)))].sort(),
        allCenters: profile.costCenters === "all",
        vesselSegments: profile.vesselSegments === "all" ? [] : [...profile.vesselSegments],
        routeIds: routeAccess.filter((r) => r.via !== "none").map((r) => r.routeId),
        routeAccess,
      } satisfies AuditPerson;
    })
    .sort((a, b) => a.name.localeCompare(b.name, "tr"));

  const admins = people.filter((p) => p.isAdmin);
  const hasRole = (p: AuditPerson, id: string) => p.roles.some((r) => r.id === id);

  /** Bir izni (listeden ya da yöneticilikten) verebilen "roller". */
  const grantersOf = (permission: Permission) => {
    const out = [{ id: SCREEN_LIST_ROLE, label: roleLabel(SCREEN_LIST_ROLE) }];
    if (!EXPLICIT_ONLY_PERMISSIONS.has(permission)) {
      out.unshift({ id: "isScreenAdmin", label: roleLabel("isScreenAdmin") });
    }
    return out;
  };

  const ROUTE_OPENING = new Set<string>(Object.values(ROUTE_PERMISSION));
  const extrasByRoute = new Map<string, Permission[]>();
  for (const permission of ALL_PERMISSIONS) {
    if (ROUTE_OPENING.has(permission)) continue;
    const routeId = permission.slice(0, permission.lastIndexOf("."));
    extrasByRoute.set(routeId, [...(extrasByRoute.get(routeId) ?? []), permission]);
  }

  const routes: AuditRoute[] = ROUTE_ORDER.map((id) => {
    const permission = ROUTE_PERMISSION[id] ?? null;
    const adminOnly = ADMIN_ONLY_ROUTE_IDS.has(id);
    const allowed = people.filter((p) => p.routeIds.includes(id));
    return {
      id,
      labelKey: ROUTE_LABEL_KEY[id] ?? id,
      permission,
      adminOnly,
      openToAll: !adminOnly && permission === null,
      people: allowed,
      roles: permission ? grantersOf(permission) : [],
      viaCounts: allowed.reduce(
        (acc, person) => {
          const via = person.routeAccess.find((r) => r.routeId === id)?.via;
          if (via && via !== "none") acc[via] += 1;
          return acc;
        },
        { role: 0, admin: 0, centers: 0, open: 0 },
      ),
      extraPermissions: (extrasByRoute.get(id) ?? []).map((extra) => ({
        permission: extra,
        labelKey: PERMISSION_LABEL_KEY[extra],
        roles: grantersOf(extra),
        people: people.filter((p) => p.permissions.includes(extra)),
      })),
    };
  });

  const rawByLabel = new Map<string, string[]>();
  for (const raw of REPORT_COST_CENTER_LIST) {
    const label = costCenterLabel(raw);
    rawByLabel.set(label, [...(rawByLabel.get(label) ?? []), raw]);
  }
  const ownerMap = buildOwnerMap(rows, names);
  const centers: AuditCenter[] = [...rawByLabel.entries()]
    .map(([label, rawNames]) => {
      // Yalnız ADIYLA yetkili olanlar; tüm merkezleri görenler ayrı sayılır (detaydaki ikinci rakam).
      const listed = people.filter((p) => !p.allCenters && p.centers.includes(label));
      return {
        label,
        rawNames: rawNames.slice().sort(),
        grantedRaw: listed.length ? [label] : [],
        people: listed,
        aliasRaw: listed.length ? rawNames.filter((raw) => raw !== label) : [],
        owners: (ownerMap.get(label) ?? []).map((o) => o.name),
      };
    })
    .sort((a, b) => a.label.localeCompare(b.label, "tr"));

  const roleIds = [...FLAG_KEYS, SCREEN_LIST_ROLE, AUTOMATION_ROLE];
  const screenRoutes = (perms: readonly Permission[]) =>
    ROUTE_ORDER.filter((routeId) => {
      const p = ROUTE_PERMISSION[routeId];
      return p !== undefined && perms.includes(p);
    });

  return {
    people,
    admins,
    roles: roleIds.map((id) => ({
      id,
      label: roleLabel(id),
      grants:
        id === "isFullAdmin"
          ? "all"
          : id === "isScreenAdmin"
            ? NON_EXPLICIT
            : id === SCREEN_LIST_ROLE
              ? [...ALL_PERMISSIONS]
              : [],
      memberCount: people.filter((p) => hasRole(p, id)).length,
      everyone: false,
      routeIds:
        id === "isFullAdmin"
          ? [...ROUTE_ORDER]
          : id === "isScreenAdmin"
            ? screenRoutes(NON_EXPLICIT)
            : id === SCREEN_LIST_ROLE
              ? screenRoutes(ALL_PERMISSIONS)
              : [],
    })),
    routes,
    centers,
    permissionLabelKey: PERMISSION_LABEL_KEY,
    stats: {
      people: people.length,
      admins: admins.length,
      roles: roleIds.length,
      centersTotal: centers.length,
      centersGranted: centers.filter((c) => c.people.length > 0).length,
      centersUngranted: centers.filter((c) => c.people.length === 0).length,
      centersWithAlias: centers.filter((c) => c.aliasRaw.length > 0).length,
      unverified: people.filter((p) => !p.verified).length,
      peopleWithoutCenter: people.filter((p) => !p.allCenters && p.centers.length === 0).length,
    },
  };
}
