import * as React from "react";
import { useMsal } from "@azure/msal-react";
import { isMsalConfigured } from "@/lib/msal";
import {
  can,
  devFullAccess,
  resolveAccessFromRow,
  type AccessProfile,
  type Permission,
} from "@/access";
import {
  getAccessState,
  loadAccessRow,
  lookupUpn,
  subscribeAccess,
  type AccessStatus,
} from "@/access/accessStore";
import { definitionsVersion, subscribeDefinitions } from "@/freight/lib/definitions/definitionsState";
import {
  getDefinitionsLoaderState,
  subscribeDefinitionsLoader,
  type DefinitionsStatus,
} from "@/freight/lib/definitions/definitionsStatus";

/** Okuma/ayrıştırma/doğrulama parçası giriş paketinde değil; kapı ilk ihtiyaçta indirir. */
const loader = () => import("@/freight/lib/definitions/definitionsLoader");

/**
 * Oturum açmış kullanıcının yetki profili.
 *
 * ── NEDEN `useMe()` DEĞİL, DOĞRUDAN MSAL ───────────────────────────────
 *
 * `useMe()` kimlik doğrulanmamışsa `src/data/user.js`'teki SAHTE kullanıcıya
 * düşer (`omer.gumus@tyrotech.example`) ve o kişi kütükte bir ADMİN. Yani
 * `useMe().email` üzerinden çözümlemek, MSAL oturumu olmayan herkese admin
 * yetkisi vermek olurdu — yetkilendirmeyi baştan anlamsız kılan bir hata.
 * Bu hook bu yüzden aktif MSAL hesabını kendisi okur ve sahte kullanıcıya
 * ASLA bakmaz.
 *
 * ── KAYNAK: YETKİ TABLOSU ──────────────────────────────────────────────
 *
 * Profil TYRO Dataverse'teki `tyro_TradeUserSecurity` satırından kurulur (`accessStore`).
 * Satır gelene kadar profil BOŞ ve `useAccessStatus()` "loading" der; uygulama kapısı o sürede
 * hiçbir şey çizmez (kilitli→açık titremesi yok). `can()` fail-closed olduğu için ara durum
 * güvenli: bekleyen bir sayfa yetkisiz sayılır, yetkili sayılmaz.
 *
 * ── GELİŞTİRME KİPİ ────────────────────────────────────────────────────
 *
 * MSAL yapılandırılmamışsa (`VITE_MSAL_CLIENT_ID` yok) uygulamanın kimlik
 * doğrulaması hiç yoktur — giriş bir sessionStorage bayrağı. Orada
 * yetkilendirmenin koruyacağı bir şey de yok, o yüzden `import.meta.env.DEV`
 * ile SINIRLI bir tam-yetki tanınır. Üretim derlemesinde bu dal Vite
 * tarafından atılır: `import.meta.env.DEV` derleme sabiti `false` olur, yani
 * MSAL'sız bir ÜRETİM derlemesi herkesi yetkisiz sayar (fail-closed).
 */
function useIdentity(): { identity: string | null; name: string | null; devNoAuth: boolean } {
  const { accounts, instance } = useMsal();
  // `accounts[0]` ilk render'da bir tik gecikebiliyor (bkz. App.jsx'teki
  // aynı gerekçe); aktif hesap doğrudan da sorulur.
  const account = accounts[0] ?? instance.getActiveAccount() ?? null;
  return {
    identity: account?.username ?? null,
    name: account?.name ?? null,
    devNoAuth: !isMsalConfigured && import.meta.env.DEV,
  };
}

/** Depodaki satır YALNIZ bu oturuma aitse kullanılır (hesap değişiminde eskisi okunmasın). */
function useOwnRowState(identity: string | null, devNoAuth: boolean) {
  const state = React.useSyncExternalStore(subscribeAccess, getAccessState);
  React.useEffect(() => {
    if (identity && !devNoAuth) loadAccessRow(identity);
  }, [identity, devNoAuth]);
  const mine = !!identity && state.upn === lookupUpn(identity);
  return { state, mine };
}

export function useAccess(): AccessProfile {
  const { identity, name, devNoAuth } = useIdentity();
  const { state, mine } = useOwnRowState(identity, devNoAuth);
  const row = mine ? state.row : null;
  // Merkez kapsamı tanımlardan (merkez listesi, ekran adları) çözülür: tanımlar yüklenince yeniden.
  const defs = React.useSyncExternalStore(subscribeDefinitions, definitionsVersion);
  return React.useMemo(
    () => (devNoAuth ? devFullAccess(identity) : resolveAccessFromRow(identity, row, name)),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `defs` bilerek: kaplar yerinde dolar
    [identity, name, devNoAuth, row, defs],
  );
}

/**
 * Tanımların (Sabit Giderler kapsamı, `lib/definitions/`) durumu — uygulama kapısı için. Oturum
 * varsa TYRO'dan, MSAL'sız geliştirmede test anlık görüntüsünden yükler.
 */
export function useDefinitionsStatus(): { status: DefinitionsStatus; error: Error | null; retry: () => void } {
  const { identity, devNoAuth } = useIdentity();
  const state = React.useSyncExternalStore(subscribeDefinitionsLoader, getDefinitionsLoaderState);
  React.useEffect(() => {
    // `import.meta.env.DEV` doğrudan burada: üretimde dal (ve anlık görüntü dosyası) pakete girmez.
    if (import.meta.env.DEV && devNoAuth) void import("@/freight/lib/definitions/definitionsDevLoader").then((m) => m.loadDevDefinitions());
    else if (identity && !devNoAuth) void loader().then((m) => m.loadDefinitions());
  }, [identity, devNoAuth]);
  const retry = React.useCallback(() => void loader().then((m) => m.loadDefinitions(true)), []);
  return { status: state.status, error: state.error, retry };
}

/**
 * Yetki satırının durumu — uygulama kapısı için. MSAL'sız geliştirmede her zaman "ready".
 * Hata ayrıntısı (`error`) kapı ekranının "teknik ayrıntı" bloğuna gider.
 */
export function useAccessStatus(): { status: AccessStatus; error: Error | null; retry: () => void } {
  const { identity, devNoAuth } = useIdentity();
  const { state, mine } = useOwnRowState(identity, devNoAuth);
  const retry = React.useCallback(() => loadAccessRow(identity, true), [identity]);
  if (devNoAuth) return { status: "ready", error: null, retry };
  return { status: mine ? state.status : "loading", error: mine ? state.error : null, retry };
}

/** Tek bir izni sorgulamanın kısa yolu. Admin her zaman `true` alır. */
export function usePermission(permission: Permission): boolean {
  const profile = useAccess();
  return can(profile, permission);
}
