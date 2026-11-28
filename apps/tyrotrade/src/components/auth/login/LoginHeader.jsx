import { motion } from "motion/react"
import { BrandText } from "@/components/brand/BrandText"
import { TyroLogo } from "@/components/brand/TyroLogo"
import { useLocale } from "@/hooks/useLocale"
import { HeaderDivider, LoginLanguageMenu, LoginNavLinks } from "../LoginControls"
import { reveal } from "./loginMotion"

/**
 * Üst şerit — solda marka bloğu (tyroTrade işareti + "tyroTrade" yazısı, altında platform adı;
 * telefonda alt satır yok), sağda Hakkımızda | dil (tanıtım sayfalarıyla aynı bileşenler,
 * `LoginControls`; Ekibimiz buradan değil Hakkımızda'daki karttan açılır); açılışta yazılarla birlikte süzülür, Bağlan'da söner. Tema ve ses yok: sayfa
 * hep beyaz, karşılama sesi yok.
 */
export function LoginHeader({ reduce, leaving, at }) {
  const { t, locale } = useLocale()
  return (
    <motion.header className="login-head" {...reveal(reduce, at, leaving)}>
      <div className="login-brand-row">
        <TyroLogo size={42} className="login-logo" aria-hidden="true" />
        <div className="login-brand-text">
          <BrandText className="login-wordmark" />
          <span className="login-subbrand" lang={locale}>
            {t("app.tagline")}
          </span>
        </div>
      </div>
      <nav className="login-nav">
        <LoginNavLinks showTeam={false} />
        <HeaderDivider />
        <LoginLanguageMenu />
      </nav>
    </motion.header>
  )
}
