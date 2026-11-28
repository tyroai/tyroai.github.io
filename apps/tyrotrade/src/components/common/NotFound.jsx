import { useLocation, useNavigate } from "react-router-dom"
import { motion, useReducedMotion } from "motion/react"
import { HugeiconsIcon } from "@hugeicons/react"
import Alert02Icon from "@hugeicons/core-free-icons/Alert02Icon"
import { useLocale } from "@/hooks/useLocale"

/**
 * 404 — böyle bir sayfa yok.
 *
 * ─── NEDEN SESSİZ YÖNLENDİRME DEĞİL ──────────────────────────────────────
 *
 * Buranın yerinde `<Navigate to="/dashboard" replace />` duruyordu: yanlış
 * yazılmış ya da artık var olmayan bir adres (eski bir yer imi, bir sohbette
 * paylaşılmış kırık link, `/analytics` gibi kaldırılmış bir rota) kullanıcıyı
 * SESSİZCE ana sayfaya atıyordu. Kullanıcı için bu "bir şey oldu ama ne"
 * demek: tıkladığı bağlantının çalışmadığını hiç öğrenemiyor, uygulamayı
 * bozuk sanıyor ya da yanlış yere geldiğini fark etmiyor.
 *
 * ⚠️ ADRESİ YAZAR. Bu ekranın en olası sebebi bir yazım hatası ya da bayat
 * bir link; kişi kendi adresini okuyup iletebilmeli. `NotAuthorizedApp`in
 * oturum adresini `break-all` ile basmasıyla aynı gerekçe.
 *
 * Görsel dili `NoAccess` ile birebir aynı (aynı kart, aynı ölçü, aynı tek
 * aksiyon) — ikisi de "istediğin yere gidemedin" sahnesi; farkı SEBEP
 * taşıyor, çerçeve değil. Ayrım ikonda ve tonda: kilit yerine uyarı, marka
 * gradyanı yerine nötr mürekkep — yetkisizlik bir KARAR, bulunamama bir
 * KAZA ve alarm tonu hak etmiyor.
 */
export function NotFound() {
  const { t } = useLocale()
  const navigate = useNavigate()
  const location = useLocation()
  const reduceMotion = useReducedMotion()

  return (
    /* `flex-1` + `overflow-auto`: kabuk sabit yükseklikte ve
       `overflow-hidden`; `min-h-full` verilse kısa pencerede kart kesilir
       ve kaydırılamazdı (NoAccess'teki ölçülmüş kararın aynısı). */
    <div className="flex flex-1 items-center justify-center overflow-auto p-4 sm:p-8">
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 300, damping: 26 }}
        className="w-full max-w-[27.5rem] rounded-2xl border border-border bg-card p-6 shadow-xl sm:p-7"
      >
        <div className="grid size-12 place-items-center rounded-xl bg-foreground/[0.06] text-muted-foreground">
          <HugeiconsIcon icon={Alert02Icon} size={24} strokeWidth={2} />
        </div>
        <h1 className="mt-4 text-lg font-semibold leading-tight">{t("notfound.title")}</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t("notfound.body")}</p>
        <p className="mt-3 rounded-lg bg-foreground/[0.04] px-3 py-2 font-mono text-[0.75rem] leading-relaxed break-all text-muted-foreground">
          {location.pathname}
        </p>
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
