import { useMemo } from "react"
import { useMsal } from "@azure/msal-react"
import { useIsAppAdmin } from "@/hooks/useAuthorizations"
import { readDevAppAdmin } from "@/lib/devAuth"
import { pageAccessFor } from "@/lib/pageAccess"

/**
 * Kitlesi daraltılmış sayfaların bu oturum için kararı — kural
 * `lib/pageAccess.js`te, burada yalnız oturumun iki girdisi okunuyor.
 *
 * ⚠️ **UPN `accounts[0].username`TEN** — `WarmStart` ve `useIsAppAdmin` ile
 * aynı hesap. Hesap yoksa (oturumsuz, ya da DEV'in `?devauth=1` kestirmesi)
 * UPN boş ve liste kitleli sayfalar KAPALI: fail-closed, kısıtlı asistanın
 * o kestirmede kilitli görünmesiyle aynı taraf.
 *
 * ⚠️ `canOpen` KİMLİĞİ YALNIZ İKİ GİRDİ DEĞİŞİNCE DEĞİŞİR (`useMemo`).
 * Yenilikler kancaları onu efekt bağımlılığına koyuyor; her render'da yeni
 * bir fonksiyon, her render'da kataloğu yeniden süzmek olurdu.
 */
export function usePageAccess() {
  const { accounts } = useMsal()
  const upn = accounts[0]?.username ?? ""
  // `"admins"` / `"appAdmins"` kitlesi: Güvenlik › Yetkiler'deki uygulama yöneticileri.
  const appAdmin = useIsAppAdmin()
  // DEV: `?devadmin=1` (yalnız `devauth` ile) yönetici sayfalarını UX ve duman denemelerine açar.
  const isAppAdmin = readDevAppAdmin() ? true : appAdmin
  return useMemo(() => pageAccessFor({ upn, isAppAdmin }), [upn, isAppAdmin])
}
