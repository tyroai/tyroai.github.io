// tyro Trade'i aileye katan yamalar (`scripts/apps.config.mjs › tyrotrade`): kabuk, telefon, dil, açılış teması, kişi.
// Kaynağın işlem sayfalarının düzeni değişmez. Ne nerede: demo/apps/tyrotrade/home/KONTRAT.md.
const LAYOUT = "src/components/layout"

/** Sözlük: aynı anahtara yeni söz */
const words = (lang, pairs) => Object.entries(pairs).map(([key, text]) => ({ file: `src/data/strings.${lang}.js`, find: new RegExp(`("${key.replaceAll(".", "\\.")}": )"[^"]*"`), replace: (_, k) => `${k}${JSON.stringify(text)}` }))
const more = (lang, text) => ({ file: `src/data/strings.${lang}.js`, find: /( *)"user\.signout": /, replace: (all, pad) => `${pad}"user.startOver": ${JSON.stringify(text)},\n${all}` })

export const FAMILY = [
  // ── Açılış: dil, başlık, ilk boyamadan önce ortak tema ve zemin (koyu temada beyaz çakmaz) ──
  { file: "index.html", find: '<html lang="tr">', replace: '<html lang="en">' },
  { file: "index.html", find: "<title>tyro Trade - Emerging Markets Operasyon Platformu</title>", replace: "<title>tyro Trade</title>" },
  { file: "index.html", find: /content="tyro Trade - [^"]*operasyon platformu\."/, replace: 'content="Vessels, waiting costs and margin in one view. Demo, all data is fictional."' },
  { file: "index.html", find: '<meta charset="UTF-8" />', replace: '<meta charset="UTF-8" />\n    <style>html { background: #f4f4f7 } html.dark { background: #08080b }</style>\n    <meta name="theme-color" content="#f4f4f6" />' },
  { file: "index.html", find: /\s*<meta name="theme-color" content="[^"]*" media="\(prefers-color-scheme: light\)" \/>\s*<meta name="theme-color" content="[^"]*" media="\(prefers-color-scheme: dark\)" \/>/, replace: "" },
  { file: "index.html", find: "if (/^\\/(login|about|team)\\/?$/.test(p)) return;", replace: "if (/\\/(login|about|team)\\/?$/.test(p)) return;" },
  {
    file: "index.html",
    find: /saved = localStorage\.getItem\("tyrotrade-theme"\);\s*var dark =[\s\S]*?\.matches\);\s*if \(dark\) document\.documentElement\.classList\.add\("dark"\);/,
    replace: `saved = localStorage.getItem("tyro-theme") || localStorage.getItem("tyrotrade-theme");
          if (saved === "dark") {
            document.documentElement.classList.add("dark");
            document.querySelector('meta[name="theme-color"]').content = "#08080b";
          }`,
  },
  { file: "index.html", find: "<body>", replace: '<body data-ty-app="trade">' },
  {
    file: "src/providers/ThemeProvider.jsx",
    find: '    document.documentElement.classList.toggle("dark", theme === "dark" && !lightOnly)\n',
    replace: `    const dark = theme === "dark" && !lightOnly
    document.documentElement.classList.toggle("dark", dark)
    document.documentElement.dataset.tyTheme = dark ? "dark" : "light"
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#08080b" : "#f4f4f6")
`,
  },
  // Sekme: bulunulan sayfa önce, uygulamanın adı sonra
  { file: "src/providers/LocaleProvider.jsx", find: /    const tagline = [^\n]*\n    document\.title = `tyro Trade - \$\{tagline\}`\n/, replace: '    if (!document.title.includes(" · ")) document.title = "tyro Trade"\n' },

  // ── Kabuk: görünüşü styles/family.css, TYRO'nun yeri layout/TyroSeat.jsx, telefon layout/PhoneTop.jsx ──
  { file: "src/main.jsx", find: 'import "./styles/phone-pages.css"\n', replace: 'import "./styles/phone-pages.css"\nimport "@tyro/ui/index.css"\nimport "./styles/family.css"\n' },
  { file: `${LAYOUT}/DashboardLayout.jsx`, find: '"--sidebar-width": "15rem"', replace: '"--sidebar-width": "232px"' },
  // Sohbetin ön ısıtması ekran yerine oturunca: açılışta sahneyle aynı anda çalışıp onu geciktiriyordu
  { file: `${LAYOUT}/DashboardLayout.jsx`, find: 'import { MobileTabBar } from "./MobileTabBar"\n', replace: 'import { MobileTabBar } from "./MobileTabBar"\nimport { Later } from "./Later"\n' },
  { file: `${LAYOUT}/DashboardLayout.jsx`, find: "{isTrade && <WarmStart />}", replace: "{isTrade && <Later><WarmStart /></Later>}" },
  // Seçili satırı beyaz kart gösterir: yanındaki çubuk kalkar
  { file: `${LAYOUT}/NavMain.jsx`, find: /\n\s*\{active && \(\s*<span\s*aria-hidden="true"\s*className="absolute -left-2 [^"]*"\s*\/>\s*\)\}/, replace: "" },
  { file: `${LAYOUT}/NavMain.jsx`, find: /\s*className=\{cn\(\s*active && "text-brand [^"]*",\s*\)\}/, replace: "" },
  { file: `${LAYOUT}/NavMain.jsx`, find: /className="cursor-pointer bg-gradient-to-r [^"]*"/, replace: 'className="fam-new cursor-pointer"' },
  { file: `${LAYOUT}/NavMain.jsx`, find: 'import { cn } from "@/lib/utils"\n', replace: "" },
  { file: `${LAYOUT}/Header.jsx`, find: /const BrandOrb = lazy\([^\n]*\n/, replace: "" },
  { file: `${LAYOUT}/Header.jsx`, find: 'import { cn } from "@/lib/utils"\n', replace: 'import { PhoneAccount, PhoneTitle } from "./PhoneTop"\nimport { SetSeat } from "./SetSeat"\nimport { TyroSeat } from "./TyroSeat"\n' },
  { file: `${LAYOUT}/Header.jsx`, find: /import \{\n  Breadcrumb,[\s\S]*?\} from "@\/components\/ui\/breadcrumb"\n/, replace: "" },
  { file: `${LAYOUT}/Header.jsx`, find: /import \{ Tooltip[^\n]*\n/, replace: "" },
  {
    file: `${LAYOUT}/Header.jsx`,
    find: /<PremiumSidebarTrigger \/>\s*<span className="h-5 w-px[\s\S]*?<\/Breadcrumb>/,
    replace: `{isPhone ? (
          <PhoneTitle label={t(pageLabelKey)} />
        ) : (
          <>
            <PremiumSidebarTrigger />
            <span aria-current="page" className="fam-page">{t(pageLabelKey)}</span>
          </>
        )}`,
  },
  {
    file: `${LAYOUT}/Header.jsx`,
    find: /\{app !== "cbot" && \(\s*<Tooltip>[\s\S]*?<\/Tooltip>\s*\)\}/,
    replace: `{!isPhone && <TyroSeat label={t("chatDock.toggle")} pressed={dockOpen} onClick={onToggleDock} />}
        {isPhone && <PhoneAccount />}`,
  },
  // Veri seti: bütün tyro uygulamalarında aynı seçim. Telefonda kişi menüsünde
  { file: `${LAYOUT}/Header.jsx`, find: '{app !== "cbot" && <AlertsPopover />}', replace: '{app !== "cbot" && !isPhone && <SetSeat />}\n        {app !== "cbot" && <AlertsPopover />}' },
  { file: `${LAYOUT}/user-menu/UserMenuContent.jsx`, find: "  onLanguageSheet,\n}) {", replace: "  onLanguageSheet,\n  sets = null,\n}) {" },
  // Anasayfa sayfanın tamamını kullanır: posta, takvim ve dosyalar kenar çentiği yerine üst şeritte durur (sohbette ve telefonda çentik kalır)
  { file: `${LAYOUT}/DashboardLayout.jsx`, find: /  const notchVisible = officeScreen && chatMode !== "dock"\n/, replace: "" },
  { file: `${LAYOUT}/DashboardLayout.jsx`, find: "  const isPhone = useIsMobile()\n", replace: '  const isPhone = useIsMobile()\n  const notchVisible = officeScreen && (activeId === "chat" || isPhone) && chatMode !== "dock"\n' },
  { file: "src/components/common/HeaderSearch.jsx", find: 'aria-label={t("header.searchAria")}\n          className={cn(\n            "ml-auto ', replace: 'aria-label={t("header.searchAria")}\n          data-slot="header-search"\n          className={cn(\n            "fam-search ml-auto ' },
  {
    file: "src/components/common/HeaderSearch.jsx",
    find: '<span className="flex-1 text-left truncate">{t("header.search")}</span>}',
    replace: '<span className="flex-1 text-left truncate">{t("header.search")}</span>}\n          {compact ? null : <kbd>{/Mac|iPhone|iPad/.test(navigator.platform) ? "⌘K" : "Ctrl K"}</kbd>}',
  },

  // ── Kişi: fotoğrafı ortak dünyadan (fixtures/demoServices.js), unvanı kurgudaki unvan; menüde "Baştan başla" ──
  { file: "src/hooks/useMe.js", find: "return `tyrotrade-photo-", replace: "return `tyrotrade-face-" }, // eski ziyaretin "fotoğraf yok" kaydı okunmasın
  { file: `${LAYOUT}/NavUser.jsx`, find: "            isAdmin={access.isAdmin}\n", replace: "" },
  { file: `${LAYOUT}/NavUser.jsx`, find: 'import UnfoldMoreIcon from "@hugeicons/core-free-icons/UnfoldMoreIcon"', replace: 'import MoreVerticalIcon from "@hugeicons/core-free-icons/MoreVerticalIcon"' },
  { file: `${LAYOUT}/NavUser.jsx`, find: "icon={UnfoldMoreIcon}", replace: "icon={MoreVerticalIcon}" },
  { file: `${LAYOUT}/user-menu/UserMenuContent.jsx`, find: 'import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"\n', replace: 'import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"\nimport ArrowReloadHorizontalIcon from "@hugeicons/core-free-icons/ArrowReloadHorizontalIcon"\nimport UserSettings01Icon from "@hugeicons/core-free-icons/UserSettings01Icon"\nimport { adminLabel } from "@/tyro-brand/tyroApps"\nimport { openTyroApp } from "@/tyro-brand/tyroPassage"\n' },
  { file: `${LAYOUT}/user-menu/UserMenuContent.jsx`, find: '          {t("user.profile")}\n        </DropdownMenuItem>\n', replace: '          {t("user.profile")}\n        </DropdownMenuItem>\n        <DropdownMenuItem className={ITEM} onClick={() => openTyroApp("admin")}>\n          <HugeiconsIcon icon={UserSettings01Icon} strokeWidth={1.8} />\n          {adminLabel()}\n        </DropdownMenuItem>\n' },
  {
    file: `${LAYOUT}/user-menu/UserMenuContent.jsx`,
    find: /( *)<DropdownMenuItem className=\{ITEM\} onClick=\{onSignOut\}>/,
    replace: (all, pad) => `${pad}{sets}
${pad}<DropdownMenuItem
${pad}  className={ITEM}
${pad}  onClick={() => {
${pad}    navigate("/dashboard")
${pad}    void import("@tyro/trade-home/state/startOver.js").then((m) => m.startAgain())
${pad}  }}
${pad}>
${pad}  <HugeiconsIcon icon={ArrowReloadHorizontalIcon} strokeWidth={1.8} />
${pad}  {t("user.startOver")}
${pad}</DropdownMenuItem>
${all}`,
  },
  more("en", "Start over"),
  more("tr", "Baştan başla"),
  more("ru", "Начать заново"),
  more("ar", "البدء من جديد"),

  // Bağlantı listesi boşken profildeki kutusu da durmasın: öteki uygulamalara uygulama menüsünden gidilir
  {
    file: "src/components/profile/CatalogCard.jsx",
    find: /<SelectionSection\s*kind="businessApp"[\s\S]*?\/>(?=\s*<\/div>)/,
    replace: (all) => `{config.allBusinessApps.length > 0 && (${all})}`,
  },

  // Kişinin yetkisi unvanı gibi okunmasın
  ...words("en", { "profile.account.roleAdmin": "Full access", "profile.admin": "Full access", "access.my.admin": "Full access: every page and every cost center." }),
  ...words("tr", { "profile.account.roleAdmin": "Tam yetki", "profile.admin": "Tam yetki", "access.my.admin": "Tam yetki: bütün sayfalar ve bütün maliyet merkezleri." }),
  { file: "src/components/about/AboutPage.jsx", find: /const SOURCE_URL = "[^"]*"/, replace: 'const SOURCE_URL = "https://tyroai.github.io"' },

  // ── Overview: fatura gemi kalkınca kesilir, kâr mal teslim edilince gerçekleşir. Yoldaki sefer "gerçekleşen"e
  //    girmez; faturaya göre tablo ile Power BI tablosu böylece aynı seferleri sayar (fixtures/demoFinance.js).
  {
    file: "src/freight/hooks/useEmOverview.ts",
    find: "export type EmOverviewModel = ",
    replace: `const isDelivered = (p: Project) => p.vesselPlan?.vesselStatus === "Completed" || p.vesselPlan?.vesselStatus === "Closed";
const realizedOnly = (p: Project): Project =>
  isDelivered(p) ? p : { ...p, salesActualUsd: undefined, salesActualQtyTons: undefined, purchaseActualUsd: undefined };

export type EmOverviewModel = `,
  },
  { file: "src/freight/hooks/useEmOverview.ts", find: "    () => applyProjectFilter(allProjects, filters, now),\n", replace: "    () => applyProjectFilter(allProjects, filters, now).map(realizedOnly),\n" },
  {
    file: "src/freight/hooks/useEmOverview.ts",
    find: /    const m = new Map<string, number>\(\);\n    for \(const r of rollup\.rows\) \{\n([\s\S]*?)    return m;\n  \}, \[rollup\.rows\]\);/,
    replace: (_, body) => `    const delivered = new Set(projects.filter(isDelivered).map((p) => p.projectNo));
    const m = new Map<string, number>();
    for (const r of rollup.rows) {
      if (!delivered.has(r.projectNo)) continue;
${body}    return m;
  }, [rollup.rows, projects]);`,
  },

  // Mali yılın ilk ayında kapanmış ay yoktur: adı boş kalan "…'a kadar bütçe $0" satırı çıkmasın
  {
    file: "src/nonagro/overview/parts.tsx",
    find: /<span>\s*<i [^>]*\/>\s*\{t\("eo\.bullet\.ytd"[^\n]*\n\s*<\/span>/,
    replace: (all) => `{b.lastMonth && (${all})}`,
  },
  // Taşıma türleri: demiryolu ve hava da tanınır. Gemi sayfası yalnız gemileri, anasayfa (ikinci değişken) bütün türleri okur.
  { file: "src/freight/lib/dataverse/composeProjects.ts", find: /  if \(u\.includes\("konteyner"\) \|\| u\.includes\("container"\)\) return "Konteyner";\n/g, replace: (all) => `${all}  if (u.includes("demir")) return "Demiryolu";\n  if (u.includes("hava")) return "Hava";\n` },
  { file: "src/freight/lib/dataverse/entities.ts", find: 'm === "Kara" ? "road" : "sea"', replace: 'm === "Gemi" || m === "Konteyner" ? "sea" : "road"' },
  { file: "src/nonagro/vessels/useVesselOps.ts", find: "export function useVesselOps(restore?: (fallback: ProjectFilterState) => ProjectFilterState) {", replace: "export function useVesselOps(restore?: (fallback: ProjectFilterState) => ProjectFilterState, every = false) {" },
  { file: "src/nonagro/vessels/useVesselOps.ts", find: "() => scopeProjectsBySegment(allProjects, access) as Project[], [allProjects, access]);", replace: '() => (scopeProjectsBySegment(allProjects, access) as Project[]).filter((p) => every || p.deliveryMode === "Gemi"), [allProjects, access, every]);' },
  // İki alıcıya bölünen sefer: ana projenin ürün satırı partilere tonajı oranında yazılır, tahmini boş kalmasın
  {
    file: "src/freight/lib/dataverse/composeProjects.ts",
    find: /const linesRaw = sub\s*\? \[\]\s*:/,
    replace: `const loadedOf = (id: string) => num(shipByProjid.get(id)?.["mserp_cargoquantity"]);
    const shipped = sub ? (subsByParent.get(parentProjid) ?? []).reduce((a, s) => a + loadedOf(readString(s, "mserp_subprojectid")), 0) : 0;
    const linesRaw = sub
      ? (linesByProjid.get(parentProjid) ?? []).map((l) => ({ ...l, mserp_qty: shipped > 0 ? (num(l["mserp_qty"]) * loadedOf(subProjid)) / shipped : 0 }))
      :`,
  },

  // ── Arama öteki tyro uygulamalarını da bulur: logosuyla yazılır, geçiş perdesiyle açılır ──
  {
    file: "src/components/common/CommandPalette.jsx",
    find: 'import { useTheme } from "@/hooks/useTheme"\n',
    replace: `import { useTheme } from "@/hooks/useTheme"
import { TyroBrandWord } from "@/tyro-brand/TyroBrand"
import { TYRO_ADMIN, appHint, openApps, pageEn } from "@/tyro-brand/tyroApps"
import { openTyroApp } from "@/tyro-brand/tyroPassage"
`,
  },
  { file: "src/components/common/CommandPalette.jsx", find: "  CommandSeparator,\n", replace: "  CommandSeparator,\n  CommandShortcut,\n" },
  {
    file: "src/components/common/CommandPalette.jsx",
    find: "          </CommandItem>\n        </CommandGroup>\n      </CommandList>",
    replace: `          </CommandItem>
        </CommandGroup>
        <CommandSeparator />

        <CommandGroup heading={pageEn() ? "Apps" : "Uygulamalar"}>
          {[...openApps("trade"), TYRO_ADMIN].filter((a) => a.id !== "trade").map((a) => (
            <CommandItem key={a.id} value={\`tyro \${a.word ?? "ai home"} \${a.hint} \${a.en}\`} onSelect={() => { close(); openTyroApp(a.id) }}>
              <TyroBrandWord product={a.word ?? undefined} height={14} fixed={false} />
              <CommandShortcut className="truncate text-xs tracking-normal">{appHint(a)}</CommandShortcut>
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>`,
  },

  // ── Aynı sayfa her yerde aynı adla ──
  ...words("en", { "tabbar.vessels": "Vessel Ops", "tabbar.fixed-costs": "Fixed Costs" }),
  ...words("tr", { "nav.chat": "Sohbet", "nav.dashboard": "Anasayfa", "tabbar.dashboard": "Anasayfa", "tabbar.vessels": "Sefer Takibi", "tabbar.fixed-costs": "Sabit Giderler" }),
]
