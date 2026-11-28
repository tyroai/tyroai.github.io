import { useMsal } from "@azure/msal-react"
import { useNavigate } from "react-router-dom"
import { isMsalConfigured, MOCK_LOGGED_IN_KEY } from "@/lib/msal"
import { markSignedOut } from "@/lib/silentSso"
import { clearAlertsRanFlag } from "@/lib/alertsStore"

/**
 * Oturumu kapatır. `NavUser`'ın menüsü ve uygulama erişim kapısı AYNI
 * fonksiyonu kullanır.
 *
 * Neden paylaşılıyor: buradaki iki incelik unutulmaya müsait ve unutulduğunda
 * arıza sessiz oluyor.
 *
 *  1. **`markSignedOut()` redirect'ten ÖNCE.** Entra oturumu bizim
 *     uygulamamızın oturumundan uzun yaşıyor; bu işaret olmadan /login'deki
 *     sessiz SSO kullanıcıyı anında geri içeri alır ve çıkış yapmak
 *     İMKÂNSIZ olur. Erişim kapısında bu daha da kritik: kilitlenmiş
 *     kullanıcı sonsuz döngüye girer.
 *  2. **Elle `navigate` YOK.** `logoutRedirect` tüm sayfayı AAD'ye götürüp
 *     `postLogoutRedirectUri`'ye (/login) döndürüyor; redirect devreye
 *     girmeden yapılan bir gezinme yarış koşulu.
 *
 * Yalnızca redirect KURULUMU başarısız olursa (nadir) yerel duruma düşer.
 */
export function useSignOut() {
  const { instance } = useMsal()
  const navigate = useNavigate()

  return async function signOut() {
    // ⚠️ Sekme başına bir kez koşan uyarı motorunun bayrağı SIFIRLANIR:
    // `sessionStorage` çıkış yönlendirmesinden sağ çıkıyor, yani aynı
    // sekmede tekrar giren kullanıcıda motor "ben zaten çalıştım" deyip
    // hiç denemiyordu. Yeni bir oturum yeni bir hesap demektir.
    clearAlertsRanFlag()
    if (isMsalConfigured) {
      const account = instance.getActiveAccount() ?? undefined
      markSignedOut()
      await instance.logoutRedirect({ account }).catch(() => {
        instance.setActiveAccount(null)
        navigate("/login")
      })
      return
    }
    window.sessionStorage.removeItem(MOCK_LOGGED_IN_KEY)
    navigate("/login")
  }
}
