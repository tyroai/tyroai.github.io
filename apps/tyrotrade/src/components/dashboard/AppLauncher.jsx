import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { motion, useMotionValue, useSpring, useTransform } from "motion/react"
import { HugeiconsIcon } from "@hugeicons/react"
import { InlineLoader } from "generative-loaders"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import Alert02Icon from "@hugeicons/core-free-icons/Alert02Icon"
import Logout03Icon from "@hugeicons/core-free-icons/Logout03Icon"
import Refresh01Icon from "@hugeicons/core-free-icons/Refresh01Icon"
import { useLocale } from "@/hooks/useLocale"
import { useConfig } from "@/hooks/useConfig"
import { useIsMobile } from "@/hooks/use-mobile"
import { useMe } from "@/hooks/useMe"
import { cn, safeExternalUrl } from "@/lib/utils"
import { IconOrLogo } from "@/components/common/IconOrLogo"
import { useAccess } from "@/hooks/useAccess"
import { canOpenRoute } from "@/access"
import { BrandOrb } from "@/components/brand/BrandOrb"
import { useSignOut } from "@/hooks/useSignOut"
import { DV_SESSION_EXPIRED } from "@/lib/dataverse"

function greetingKey(hour) {
  if (hour >= 5 && hour < 12) return "chat.greeting.morning"
  if (hour >= 12 && hour < 18) return "chat.greeting.afternoon"
  if (hour >= 18 && hour < 22) return "chat.greeting.evening"
  return "chat.greeting.night"
}

// Karşılama oturumda BİR KEZ ve kısa oynar: en sık açılan sayfa, her girişte 1,5 sn'lik
// kelime kelime açılış eylemi geciktiriyordu (Emil: sık görülen ekran canlandırılmaz).
const EASE_OUT = [0.23, 1, 0.32, 1]
let heroPlayed = false

const wordVariants = {
  hidden: { opacity: 0, y: 6 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.22, ease: EASE_OUT } },
}

const lineVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.03 } },
}

/** İlk çizimde `true` (oturumdaki ilk açılış); sonraki açılışlarda giriş animasyonu yok. */
function useFirstVisit() {
  const [first] = useState(() => !heroPlayed)
  useEffect(() => {
    heroPlayed = true
  }, [])
  return first
}

/**
 * The three trade-operations pages, surfaced on the home screen as shortcuts.
 *
 * Deliberately a static list rather than Dataverse-driven like the app cards:
 * these are routes inside this app, not launcher entries someone can add or
 * remove from /settings. Keep in sync with Sidebar.jsx's navOperations.
 */
const OPERATION_PAGES = [
  { id: "em-overview", path: "/em-overview", labelKey: "nav.emOverview", iconName: "ChartLineData01Icon", descKey: "launcher.pages.emOverview" },
  { id: "vessels", path: "/vessels", labelKey: "nav.vessels", iconName: "CompassIcon", descKey: "launcher.pages.vessels" },
  { id: "fixed-costs", path: "/fixed-costs", labelKey: "nav.fixedCosts", iconName: "Coins02Icon", descKey: "launcher.pages.fixedCosts" },
  { id: "data", path: "/data", labelKey: "nav.data", iconName: "ClipboardIcon", descKey: "launcher.pages.data" },
]

function HeroSection({ onNewChat, onGoToWork }) {
  const { t } = useLocale()
  const isMobile = useIsMobile()
  const me = useMe()
  const greetHour = new Date().getHours()
  const firstName = (me.name || "").split(" ")[0]
  const greetingText = t(greetingKey(greetHour))
  const greetingWords = greetingText.split(" ")
  const first = useFirstVisit()

  // Mouse parallax — orb subtly follows cursor (desktop only)
  const mouseX = useMotionValue(0)
  const mouseY = useMotionValue(0)
  const springConfig = { stiffness: 70, damping: 18, mass: 0.6 }
  const orbX = useSpring(useTransform(mouseX, [-1, 1], [-12, 12]), springConfig)
  const orbY = useSpring(useTransform(mouseY, [-1, 1], [-10, 10]), springConfig)

  useEffect(() => {
    if (isMobile) return
    function handle(e) {
      const x = (e.clientX / window.innerWidth - 0.5) * 2
      const y = (e.clientY / window.innerHeight - 0.5) * 2
      mouseX.set(x)
      mouseY.set(y)
    }
    window.addEventListener("mousemove", handle, { passive: true })
    return () => window.removeEventListener("mousemove", handle)
  }, [isMobile, mouseX, mouseY])

  return (
    <section className="relative">
      {/* Vertical rhythm is tuned so the greeting, the assistants AND the
          operation pages all land above the fold on a laptop — the hero used
          to eat enough height that the second section was cut in half. */}
      <div className="grid grid-cols-1 items-center gap-4 pt-8 pb-2 md:grid-cols-[1.4fr_1fr] md:gap-10 md:pt-8 md:pb-3 [@media(max-height:880px)]:md:pt-3 [@media(max-height:880px)]:md:pb-0 [@media(max-height:880px)]:md:gap-6 [@media(max-height:820px)]:md:pt-1">
        {/* LEFT — greeting + CTA */}
        <div className="space-y-4 [@media(max-height:880px)]:space-y-2">
          <motion.h1
            initial={first ? "hidden" : false}
            animate="visible"
            variants={lineVariants}
            className="text-3xl font-semibold tracking-tight leading-[1.1] sm:text-4xl md:text-[2.75rem] [@media(max-height:880px)]:md:text-[2.125rem] [@media(max-height:820px)]:md:text-[1.875rem]"
          >
            {greetingWords.map((word, i) => (
              <motion.span key={`g-${i}`} variants={wordVariants} className="inline-block">
                {word}
                {i < greetingWords.length - 1 && " "}
              </motion.span>
            ))}
            <motion.span variants={wordVariants} className="inline-block">
              ,&nbsp;
            </motion.span>
            <motion.span
              variants={wordVariants}
              className="inline-block bg-gradient-to-r from-brand-from via-brand-via to-brand-to bg-clip-text text-transparent"
            >
              {firstName}
            </motion.span>
            <motion.span variants={wordVariants} className="inline-block">
              .
            </motion.span>
          </motion.h1>

          <motion.p
            initial={first ? { opacity: 0, y: 4 } : false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, delay: 0.08, ease: EASE_OUT }}
            className="max-w-lg text-base leading-relaxed text-muted-foreground sm:text-lg"
          >
            {t("dashboard.hero.subtitle")}
          </motion.p>

          <motion.div
            initial={first ? { opacity: 0, y: 4 } : false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, delay: 0.12, ease: EASE_OUT }}
            className="flex flex-wrap items-center gap-3 pt-1"
          >
            {/* Two actions only; everything else is one click away in the
                cards below, which is why there is no third "see pages" link
                competing with them.

                The two swapped on 2026-08-13, at request: the brand-gradient
                button now starts a chat and the period read drops to the
                quiet link beside it. This reverses the original call — that
                a trade operations platform should lead with the work rather
                than the assistant — so if the hero ever reads oddly, this is
                the line to revisit. */}
            <button
              type="button"
              onClick={onNewChat}
              className={cn(
                "group inline-flex items-center gap-2 rounded-full",
                "bg-gradient-to-r from-brand-from via-brand-via to-brand-to",
                "px-5 py-2.5 text-sm font-semibold text-white shadow-sm",
                "transition-shadow duration-200 hover:shadow-lg hover:brightness-110",
              )}
            >
              {/* Renk VERİLMEDİ, bilerek: bu bileşen `currentColor` ile
                  çiziyor ve butonun kendisi `text-white` taşıyor, yani
                  yazıyla aynı mürekkebi kendiliğinden alıyor. Sabit bir renk
                  yazmak, yazı rengi değiştiği gün ikisini ayrıştırırdı.

                  Boyut 20, 24 değil: bu bileşen `ThinkingOrb`'un aksine
                  serbest ölçek alıyor (64/20 kısıtı yok), ve 24 butonu
                  40px'ten 44px'e çıkarıyordu. 20'de buton eski yüksekliğine
                  dönüyor ve glif 14px yazının yanında orantılı kalıyor. */}
              <InlineLoader variant="fold" size={20} speed={0.75} />
              {t("dashboard.hero.tertiary")}
              <HugeiconsIcon
                icon={ArrowRight01Icon}
                className="size-4 transition-transform group-hover:translate-x-0.5"
                strokeWidth={2}
              />
            </button>
            {/* Yalnız E.M Bakış'ı açabilene çizilir (`onGoToWork` o zaman
                verilir) — operasyon kartlarının kuralının aynısı. Koşulsuz
                çizildiğinde Sabit Giderler'e sınırlı kullanıcı, açamayacağı
                bir sayfanın bağlantısını görüyor ve kapı ekranına düşüyordu. */}
            {onGoToWork && (
              <button
                type="button"
                onClick={onGoToWork}
                className="min-h-11 px-1 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                {t("dashboard.hero.cta")}
              </button>
            )}
          </motion.div>
        </div>

        {/* Orb: masaüstünde sağda; telefonda selamlamanın ÜSTÜNDE ve ortada (TYRO selam veriyor). */}
        <div className="order-first flex justify-center md:order-none md:justify-end">
          <motion.div
            initial={first ? { opacity: 0, scale: 0.96 } : false}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3, ease: EASE_OUT }}
            style={{ x: orbX, y: orbY }}
          >
            {/* Gerçek düğme: klavyeyle Enter/Boşluk çalışır. Basış genel kuraldan (scale .97). */}
            <button
              type="button"
              onClick={onNewChat}
              aria-label={t("nav.quickAction")}
              className="cursor-pointer rounded-full outline-none focus-visible:ring-2 focus-visible:ring-brand-via/40"
              style={{ WebkitTapHighlightColor: "transparent" }}
            >
              <BrandOrb surface="dashboard" state="idle" size={isMobile ? 120 : 156} />
            </button>
          </motion.div>
        </div>
      </div>
    </section>
  )
}

function LauncherCard({
  iconName,
  logo,
  title,
  subtitle,
  onClick,
  index = 0,
  accent = "brand",
}) {
  // Üç bölüm, üç AYRI muamele — hepsi paletin kendi renklerinden:
  //   asistanlar  → marka gradyanı, beyaz ikon (en baskın; sayfanın kahramanı)
  //   operasyon   → açık marka zemini, koyu marka ikonu
  //   iş uygulama → dolu koyu marka, beyaz ikon
  // Eskiden operasyon sayfaları da varsayılan "brand"e düşüyordu, yani
  // asistanlarla BİREBİR aynı rozeti taşıyorlardı ve iki bölüm tek bir liste
  // gibi okunuyordu.
  //
  // Operasyon için ayrı bir KOYU renk aranmadı, çünkü paletlerde öyle bir
  // token yok: 16 paletin 5'inde `--brand-deep` beyazla 3:1'in bile altında
  // (ölçüldü — amber, sky, violet, sunset-gradient, peach-sorbet), yani
  // "üçüncü koyu dolgu" her palette çalışmazdı. Açık zemin + koyu ikon hem
  // farkı hem okunurluğu aynı anda çözüyor ve `--brand-soft` her palette
  // tanımlı. `text-brand-deep`, tabandaki `text-white`'ı tailwind-merge ile
  // devralır.
  const accentClass =
    accent === "brand"
      ? "bg-gradient-to-br from-brand-from via-brand-via to-brand-to"
      : accent === "business"
        ? "bg-brand-deep"
        : accent === "pages"
          ? "bg-brand-soft text-brand-deep"
          : ""
  return (
    <motion.button
      type="button"
      onClick={onClick}
      initial={heroPlayed ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, delay: Math.min(index, 6) * 0.03, ease: EASE_OUT }}
      className={cn(
        "group relative flex h-full w-full flex-col items-start gap-3 rounded-2xl border border-border bg-card p-4 text-left",
        "transition-[border-color,box-shadow] duration-200",
        "hover:border-brand/40 hover:shadow-lg",
      )}
    >
      <div
        className={cn(
          "grid size-11 shrink-0 place-items-center overflow-hidden rounded-xl text-white shadow-sm",
          accentClass,
        )}
      >
        <IconOrLogo iconName={iconName} logo={logo} className="size-5" />
      </div>
      <div className="flex w-full flex-col gap-0.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold leading-tight">{title}</h3>
          <HugeiconsIcon
            icon={ArrowRight01Icon}
            className="size-4 shrink-0 text-muted-foreground/40 transition group-hover:translate-x-0.5 group-hover:text-brand"
          />
        </div>
        <p className="text-xs leading-snug text-muted-foreground line-clamp-2">{subtitle}</p>
      </div>
    </motion.button>
  )
}

function Section({ title, subtitle, children, first = false }) {
  return (
    <section className={cn("space-y-3 [@media(max-height:820px)]:space-y-2", !first && "pt-1 [@media(max-height:820px)]:pt-0")}>
      <div className="px-1">
        <h2 className="text-base font-semibold tracking-tight text-foreground">{title}</h2>
        <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>
      </div>
      {/* Cards: 1-col below 420 px (very small phones), 2-col from 420 px so
          standard phones (375/390/414 viewports) get the denser 2-col grid
          without horizontal scroll. */}
      <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {children}
      </div>
    </section>
  )
}

/**
 * KATALOG OKUNAMADI ŞERİDİ — "ne oldu" değil, "ne yapmalıyım".
 *
 * ⚠️ 2026-09-09'da istek üzerine yeniden yazıldı. Eski hâli tek satırdı ve
 * üç şeyi birden yanlış yapıyordu (sahada bildirildi):
 *
 *  1. Manşet HER hataya aynı şeyi diyordu: "yetkiniz kısıtlı — yöneticinize
 *     sorun". Oysa en sık çıkan hata BELİRTECİN SÜRESİNİN DOLMASI ve onun
 *     çözümü tamamen kullanıcıda: çıkış yap, tekrar gir. Kullanıcıyı
 *     yöneticiye yollamak, kendi çözebileceği bir şey için onu bekletmekti.
 *  2. Yapılacak iş SOLUK griydi (`text-muted-foreground`) ve manşetin
 *     ARDINA, aynı satıra iliştirilmişti — yani ekranın en önemsiz görünen
 *     parçası, tek eyleme çağrısıydı.
 *  3. O parça `Error.message`in kendisiydi: İngilizce, dört dilde de aynı,
 *     ve bir son kullanıcının okuyacağı bir cümle değil.
 *
 * Yeni kural: ÜNLEM + MANŞET + NE YAPILACAĞI (soluk DEĞİL) + varsa DÜĞME,
 * ham mesaj yalnız açılır "teknik ayrıntı"da. Kullanıcı bize sormadan
 * çözebilmeli.
 */
function ConfigAlert({ error }) {
  const { t } = useLocale()
  const signOut = useSignOut()
  const expired = error.code === DV_SESSION_EXPIRED
  const kind = expired ? "expired" : "generic"
  return (
    <div
      role="status"
      className="col-span-full flex items-start gap-2.5 rounded-xl border border-warning/40 bg-warning/10 px-3 py-3 text-[0.78125rem] leading-snug"
    >
      <HugeiconsIcon
        icon={Alert02Icon}
        aria-hidden="true"
        className="mt-px size-4 shrink-0 text-warning"
        strokeWidth={2}
      />
      <div className="flex min-w-0 flex-col gap-1.5">
        <span className="font-semibold text-foreground">{t(`launcher.agents.alert.${kind}.title`)}</span>
        {/* Gövde MÜREKKEPTE, `muted` DEĞİL: burada yazan şey kullanıcının
            yapacağı iş — sayfanın en okunması gereken cümlesi. */}
        <span className="text-foreground/85">{t(`launcher.agents.alert.${kind}.body`)}</span>
        <button
          type="button"
          onClick={expired ? signOut : () => window.location.reload()}
          className="mt-0.5 inline-flex w-fit items-center gap-1.5 rounded-lg bg-foreground px-2.5 py-1.5 text-[0.75rem] font-medium text-background transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
        >
          <HugeiconsIcon icon={expired ? Logout03Icon : Refresh01Icon} className="size-3.5" strokeWidth={2} />
          {t(`launcher.agents.alert.${kind}.action`)}
        </button>
        {/* Ham cümle SİLİNMEZ — bir destek turunda tek teşhis kaynağı odur
            (freight'in 403 bloğuyla aynı karar). Ama kapalı başlar. */}
        {error.message && (
          <details className="mt-0.5">
            <summary className="w-fit cursor-pointer text-[0.6875rem] text-muted-foreground hover:text-foreground">
              {t("launcher.agents.alert.detail")}
            </summary>
            <p className="mt-1 break-words font-mono text-[0.6875rem] text-muted-foreground">{error.message}</p>
          </details>
        )}
      </div>
    </div>
  )
}

export function AppLauncher({ onOpenChat, onNewChat }) {
  const { t, locale } = useLocale()
  const { agents, businessApps, error: configError } = useConfig()
  const navigate = useNavigate()
  const access = useAccess()

  // Yetkisiz sayfanın kartı çizilmez — sidebar ile aynı kural, aynı
  // fonksiyon (bkz. access/resolve.ts → canOpenRoute). Kart tıklanabilir
  // kalıp rotada engellenseydi kullanıcı her seferinde kapıya kadar
  // yürüyüp geri dönerdi.
  const visiblePages = OPERATION_PAGES.filter((page) => canOpenRoute(access, page.id))

  const agentSubtitle =
    locale === "tr" ? "Sohbet başlat ve sorularını sor" : "Start a chat and ask your questions"

  return (
    <div className="notch-gutter mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col gap-4 overflow-y-auto px-3 pb-10 sm:gap-5 sm:px-4 sm:pb-12 lg:px-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <HeroSection
        onNewChat={onNewChat}
        onGoToWork={canOpenRoute(access, "em-overview") ? () => navigate("/em-overview") : undefined}
      />

      {/* Elegant divider */}
      <div
        aria-hidden="true"
        className="h-px w-full bg-gradient-to-r from-transparent via-border to-transparent"
      />

      <div id="pages" className="flex flex-col gap-6 scroll-mt-20 [@media(max-height:820px)]:gap-3">
        {/* ⚠️ Boş bölüm ÇİZİLMEZ — `visiblePages`in kuralının aynısı: başlık
            + altyazı kalıp altı boş bir ızgara, kartların yüklenmediği
            izlenimi verir. 2026-09-10'dan beri ULAŞILABİLİR: asistan listesi
            Profilim'den herkese açık ve hepsi gizlenebilir. */}
        {agents.length > 0 && (
        <Section
          first
          title={t("launcher.agents.title")}
          subtitle={t("launcher.agents.subtitle")}
        >
          {/* ⚠️ "SORAMADIK ≠ VERİ YOK". Katalog Dataverse'ten okunamadığında
              ConfigProvider pakete gömülü SEED listesine düşüyor ve bu, ekranda
              gerçek katalogdan ayırt edilemiyordu — kullanıcı olmayan bir
              asistanı ve eski açıklamayı gerçek sanıyor, üstelik seed satırının
              `agentId`si boş olduğu için sohbet de mock dalına düşüp ne
              sorulursa sorulsun açıklamayı cevap diye basıyor (sahada görüldü).
              Şerit yalnızca çekim DÜŞTÜĞÜNDE çizilir; başarılı okumada tek
              piksel değişmez. */}
          {configError && <ConfigAlert error={configError} />}
          {agents.map((agent, i) => (
            <LauncherCard
              key={agent.id}
              iconName={agent.iconName}
              logo={agent.logo}
              title={agent.name}
              subtitle={agent.description || agentSubtitle}
              onClick={() => onOpenChat?.(agent.id)}
              index={i}
            />
          ))}
        </Section>
        )}

        {/* Operation pages sit directly under the assistants: they are the
            work this platform exists for, and they route inside the app
            rather than opening an external system like the cards below. */}
        {/* Tek bir sayfaya bile yetkisi olmayan kullanıcıda bölüm tamamen
            düşer: başlık + altyazı kalıp altı boş bir ızgara, kartların
            yüklenmediği izlenimi verirdi. */}
        {visiblePages.length > 0 && (
        <Section title={t("launcher.pages.title")} subtitle={t("launcher.pages.subtitle")}>
          {visiblePages.map((page, i) => (
            <LauncherCard
              key={page.id}
              iconName={page.iconName}
              title={t(page.labelKey)}
              subtitle={t(page.descKey)}
              onClick={() => navigate(page.path)}
              index={i}
              accent="pages"
            />
          ))}
        </Section>
        )}

        {businessApps.length > 0 && (
        <Section title={t("launcher.businessApps.title")} subtitle={t("launcher.businessApps.subtitle")}>
          {businessApps.map((app, i) => (
            <LauncherCard
              key={app.id}
              iconName={app.iconName}
              logo={app.logo}
              title={app.name}
              subtitle={app.description}
              onClick={() => {
                const safe = safeExternalUrl(app.url)
                if (safe !== "#") window.open(safe, "_blank", "noopener,noreferrer")
              }}
              index={i}
              accent="business"
            />
          ))}
        </Section>
        )}
      </div>
    </div>
  )
}
