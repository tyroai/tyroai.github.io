import "@/lib/i18n/meet"
import { useEffect } from "react"
import { motion, useReducedMotion } from "motion/react"
import { useIsMobile } from "@/hooks/use-mobile"
import { useLocale } from "@/hooks/useLocale"
import { useMediaQuery } from "@/hooks/useMediaQuery"
import { LoginConnect } from "./login/LoginConnect"
import { LoginHeader } from "./login/LoginHeader"
import { LoginStage } from "./login/LoginStage"
import { LoginTitle } from "./login/LoginTitle"
import { INTRO, reveal } from "./login/loginMotion"
import { useLoginConnect } from "./login/useLoginConnect"
import { useLoginMood } from "./login/useLoginMood"
import "./login/login.css"

const HINT_ID = "login-sso-hint"

function useMascotSize() {
  const phone = useIsMobile()
  const tiny = useMediaQuery("(max-height: 520px)")
  const low = useMediaQuery("(max-height: 720px)")
  const mid = useMediaQuery("(max-height: 820px)")
  const tall = useMediaQuery("(min-height: 960px)")
  const tallPhone = useMediaQuery("(min-height: 880px)")
  if (tiny) return 84
  if (phone) return low ? 160 : tallPhone ? 250 : 215
  if (low) return 170
  if (mid) return 200
  return tall ? 300 : 260
}

export function LoginPage() {
  const { t, locale } = useLocale()
  const reduce = useReducedMotion()
  const phone = useIsMobile()
  const size = useMascotSize()
  const { busy, connect, attempt } = useLoginConnect()
  const mood = useLoginMood(busy)
  const dir = locale === "ar" ? "rtl" : undefined
  const at = attempt > 0 ? 0 : INTRO.textAt

  useEffect(() => {
    const previous = document.title
    document.title = `${t("meet.pageTitle")} · tyro ai`
    return () => {
      document.title = previous
    }
  }, [t])

  return (
    <div className="login-page" key={attempt}>
      <LoginHeader reduce={reduce} leaving={busy} at={at} />
      <main className="login-main">
        <LoginTitle reduce={reduce} leaving={busy} at={at} />
        <motion.p className="login-sub" dir={dir} {...reveal(reduce, at + 0.25, busy)}>
          {t("login.motto")} {t("login.mottoEnd")}
        </motion.p>
        <LoginStage
          size={size}
          mood={mood}
          phone={phone}
          reduce={reduce}
          leaving={busy}
          intro={attempt === 0}
        />
        <motion.div {...reveal(reduce, at + 0.55, busy)}>
          <LoginConnect busy={busy} onConnect={connect} describedBy={HINT_ID} />
        </motion.div>
        <span id={HINT_ID} className="sr-only">
          {t("login.ssoHint")}
        </span>
      </main>
      <motion.footer className="login-foot" {...reveal(reduce, at + 0.75, busy)}>
        {t("login.copyright", { year: new Date().getFullYear() })}
      </motion.footer>
      { }
      {busy && (
        <span className="sr-only" aria-live="polite">
          {t("login.connectingTitle")}
        </span>
      )}
    </div>
  )
}
