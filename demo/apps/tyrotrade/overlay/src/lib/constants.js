// Tenant-scoped constants live here so admin/security-gating IDs stay
// co-located with other Azure AD identifiers (CLIENT_ID, TENANT_ID,
// DATAVERSE_URL in src/lib/msal.js) and so future UI surfaces (an
// admin-only sidebar entry, a "request access" CTA, etc.) can import
// the same ID without each component shipping its own copy.

/**
 * Entra ID security group "BT Tyrotech Business" (39 direct members at
 * provisioning time). Membership is read by `src/hooks/useIsInGroup` —
 * primary read off `account.idTokenClaims.groups`, fallback to Microsoft
 * Graph `POST /me/checkMemberGroups`.
 *
 * 2026-08-29'a kadar /settings'in katalog sekmelerini (AI Asistanlar /
 * İş Uygulamaları) bu grup açıyordu; artık AÇMIYOR. Sayfanın kendisi zaten
 * yalnızca yöneticiye açık (`canOpenRoute(profile, "settings")`, bkz.
 * CLAUDE.md "/settings YALNIZCA yönetici"), yani sayfayı görebilen zaten
 * sekmeleri de görmeli — iki ayrı yetki kaynağı, birbirini tanımayan iki
 * kapı demekti: grup üyeliği çözülemediğinde (`GroupMember.Read.All`
 * onaysız) sayfayı açabilen yönetici sekmeleri göremiyordu.
 *
 * Sabit ve hook DURUYOR: yetkiyi Entra gruplarına taşımak istenirse çalışan bir
 * grup üyeliği sorgusu hazır (bkz. `docs/features/yetkiler.md`).
 */
export const ADMIN_GROUP_ID = "00000000-0000-4000-8000-0000000000ad"
