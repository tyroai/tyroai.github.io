import { useNavigate } from "react-router-dom"
import { HugeiconsIcon } from "@hugeicons/react"
import SquareLock02Icon from "@hugeicons/core-free-icons/SquareLock02Icon"
import { motion, useReducedMotion } from "motion/react"
import { useAccess } from "@/hooks/useAccess"
import { can, canOpenRoute } from "@/access"
import { useLocale } from "@/hooks/useLocale"

/**
 * Yetkisiz kullanıcının gördüğü sayfa.
 *
 * NEDEN SESSİZ YÖNLENDİRME DEĞİL: `/em-overview`'a yer imi koymuş ya da
 * bağlantıyı e-postayla almış bir kullanıcı `/dashboard`'a atılırsa
 * uygulamanın bozuk olduğunu düşünür ve BT'ye "sayfa açılmıyor" diye yazar.
 * Kapının kapalı OLDUĞUNU ve kimin oturumunda kapalı olduğunu söylemek, o
 * destek turunu baştan bitirir.
 *
 * Oturum kimliği bilinçli olarak yazılı: yetki listeleri UPN üzerinden
 * çalışıyor ve kullanıcı ikinci bir hesapla (konuk, kişisel) girmiş olabilir.
 * "Hangi kullanıcıyla bakıyorsun" sorusu bu satır olmadan telefonla
 * sorulmak zorunda.
 *
 * Dil `NotAuthorizedApp` ile aynı: kilit ikonu, marka gradyanlı kutu, tek
 * aksiyon. Kırmızı/destructive YOK — kullanıcı hata yapmadı.
 */
export function NoAccess({ pageLabel }) {
  const { t } = useLocale()
  const navigate = useNavigate()
  const profile = useAccess()
  const reduceMotion = useReducedMotion()

  return (
    /* `flex-1` + `overflow-auto`: kabuk (DashboardLayout) sabit yükseklikte
       ve `overflow-hidden`; `min-h-full` verilse kısa bir pencerede kart
       kesilir ve kaydırılamazdı. */
    <div className="flex flex-1 items-center justify-center overflow-auto p-4 sm:p-8">
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 300, damping: 26 }}
        className="w-full max-w-[27.5rem] rounded-2xl border border-border bg-card p-6 shadow-xl ring-1 ring-brand/10 sm:p-7"
      >
        <div className="grid size-12 place-items-center rounded-xl bg-gradient-to-br from-brand-from via-brand-via to-brand-to text-white shadow-md">
          <HugeiconsIcon icon={SquareLock02Icon} size={24} strokeWidth={2} />
        </div>
        <h1 className="mt-4 text-lg font-semibold leading-tight">{t("access.page.title")}</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {t("access.page.body").replace("{label}", pageLabel)}
        </p>
        {profile.label ? (
          <p className="mt-3 rounded-lg bg-foreground/[0.04] px-3 py-2 text-[0.75rem] leading-relaxed text-muted-foreground">
            {t("access.page.session").replace("{user}", profile.label)}
          </p>
        ) : null}
        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={() => navigate("/dashboard")}
            className="inline-flex h-9 items-center rounded-lg bg-brand-deep px-4 text-sm font-semibold text-white shadow-sm outline-none transition hover:brightness-110 focus-visible:ring-2 focus-visible:ring-brand-via/40 active:scale-[0.98]"
          >
            {t("access.page.home")}
          </button>
        </div>
      </motion.div>
    </div>
  )
}

/**
 * Rota koruması. İzin yoksa çocuğu HİÇ MOUNT ETMEZ.
 *
 * Mount etmemek gizlemekten farklı ve burada fark önemli: freight sayfaları
 * mount olur olmaz Dataverse'e sorgu atıyor (`useFixedCosts`,
 * `useBudgetCosts`, ayna yenileme). CSS ile saklanan bir sayfa o sorguları
 * yine atar, yani veri yetkisiz kullanıcının tarayıcısına iner ve
 * IndexedDB aynasına yazılır. Ağ katmanı bu uygulamada bir kapı değil —
 * Dataverse istemcisi kullanıcının kendi token'ıyla konuşuyor — o yüzden
 * tek doğru davranış isteği hiç başlatmamaktır.
 */
export function RequirePermission({ permission, pageLabel, children }) {
  const profile = useAccess()
  if (!can(profile, permission)) return <NoAccess pageLabel={pageLabel} />
  return children
}

/**
 * Yalnızca YÖNETİCİ kapısı — bugün tek kullanıcısı `/security`.
 *
 * Bir `Permission` uydurulmadı bilerek: hiçbir role verilmeyen sahte bir
 * izin, izin listesini okuyan kişiye "bu birine verilebilir" yalanını
 * söylerdi. Yetki denetimi bir rolün parçası değil, uygulamanın yönetimidir.
 *
 * Kapı `canOpenRoute` ile AYNI kaynaktan karar verir; gezinme yüzeyleri de
 * onu çağırıyor, yani menüde görünen ile açılabilen ayrışamaz.
 *
 * ⚠️ **ROTA ADI PROP'TUR, GÖMÜLÜ DEĞİL** (2026-09-10, sahada yakalandı).
 * Bileşen sabit `"settings"` soruyordu; `/settings` kaldırılınca o ad
 * `ADMIN_ONLY_ROUTES`tan da düştü ve `canOpenRoute` BİLİNMEYEN rotaya
 * `true` dönüyor (`permission === undefined ? true`). Sonuç: `/security` —
 * 54 kişinin UPN'i, rolleri ve maliyet merkezi kapsamı — giriş yapmış HER
 * kullanıcıya adresi yazarak açılır hâle geldi. Sidebar ve komut paleti
 * bağlantıyı doğru şekilde gizlediği için kusur GÖRÜNMÜYORDU; tek bir
 * paylaşılmış adrese kadar.
 *
 * Prop bu sınıftan bir sapmayı yapısal olarak imkânsız kılar: kapı artık
 * KORUDUĞU rotayı soruyor.
 */
export function RequireAdmin({ routeId, pageLabel, children }) {
  const profile = useAccess()
  if (!canOpenRoute(profile, routeId)) return <NoAccess pageLabel={pageLabel} />
  return children
}
