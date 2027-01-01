import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import ArrowDown01Icon from "@hugeicons/core-free-icons/ArrowDown01Icon"
import HelpCircleIcon from "@hugeicons/core-free-icons/HelpCircleIcon"
import Moon02Icon from "@hugeicons/core-free-icons/Moon02Icon"
import MoreVerticalIcon from "@hugeicons/core-free-icons/MoreVerticalIcon"
import Search01Icon from "@hugeicons/core-free-icons/Search01Icon"
import UserSettings01Icon from "@hugeicons/core-free-icons/UserSettings01Icon"
import SidebarLeft01Icon from "@hugeicons/core-free-icons/SidebarLeft01Icon"
import Sun03Icon from "@hugeicons/core-free-icons/Sun03Icon"
import ViewIcon from "@hugeicons/core-free-icons/ViewIcon"
import { TyroBrandWord } from "@tyro/brand/TyroBrand.jsx"
import { TyroAppSwitcher } from "@tyro/brand/TyroAppSwitcher.jsx"
import { adminLabel } from "@tyro/brand/tyroApps.js"
import { openTyroApp } from "@tyro/brand/tyroPassage.js"
import { Icon } from "./Icon.jsx"
import { Button, Face, Menu } from "./controls.jsx"
import { Orb } from "./Orb.jsx"
import { Ask } from "./Ask.jsx"
import { LightProvider, useLight } from "./Light.jsx"
import { Tips } from "./Tips.jsx"
import { toast, Toasts } from "./Toast.jsx"
import { useKeys, usePhone, useSnug, useTheme } from "./lib/hooks.js"
import { keyText } from "./lib/keys.js"
import { tx } from "./lib/format.js"

const read = (k) => { try { return JSON.parse(localStorage.getItem(k) ?? "null") } catch { return null } }
/** Menüdeki sayı: binlik ayırıcıyla (2.772) */
const tally = (v) => (typeof v === "number" ? (v ? v.toLocaleString(tx("tr-TR", "en-US")) : undefined) : v || undefined)
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* özel pencere */ } }

/**
 * Uygulama kabuğu. Uygulamanın `main.jsx`i `<html data-ty-app="…">` ve temayı kurar (bkz. mount).
 * nav: [{ id, label, icon, count, lit, group, bar: true (mobil çubukta) }]; telefonda bütün sayfalar, logonun altındaki sayfa adının menüsünde
 * tyro: içgörüler [{ id, page, before, at, text, action }] → küre düğmesi ışık tutar; tour: aynı biçimde, kürenin solundaki "?" açar (telefonda kişi menüsü)
 * ask: { items, answer, chips } · crumbs: [{ label, go }] (son öğe sayfanın adı)
 * actions: üst şeritte sağda (telefonda görünmez: aynı komutlar `menu` ve `ask.items`te de olsun)
 * menu: kişi menüsüne ek satırlar · fit: sayfa kaymaz, çocuk tam boy
 */
function Frame({ app, me, nav, page, onGo, crumbs, actions, tyro = [], tour, ask, menu = [], fit, children }) {
  // Geniş ekranda dar çubuk kalıcı bir tercih; tablette ve alçak pencerede hep dar, açılınca sayfanın üstüne gelir
  const [slim, setSlim] = useState(() => read("tyro-rail") === true)
  const [over, setOver] = useState(false)
  const snug = useSnug()
  const rail = snug ? !over : slim
  const [asking, setAsking] = useState(false), view = useRef(null)
  const [theme, flip] = useTheme()
  const phone = usePhone()
  const { light } = useLight()
  const seenKey = seenOf(app)
  const [seen, setSeen] = useState(() => read(seenKey) ?? [])
  // "Nasıl okunur?" ilk ziyarette birkaç saniye ışır, sonra susar
  const [novice, setNovice] = useState(() => !read(tourOf(app)))
  const learnt = useCallback(() => { write(tourOf(app), 1); setNovice(false) }, [app])
  useEffect(() => {
    const on = (e) => { if (e.detail.app === app) { setSeen(e.detail.ids); setNovice(!read(tourOf(app))) } }
    addEventListener("tyro:gordu", on)
    return () => removeEventListener("tyro:gordu", on)
  }, [app])
  const fresh = tyro.filter((s) => !seen.includes(s.id))
  const toggle = () => (snug ? setOver((v) => !v) : setSlim((v) => { write("tyro-rail", !v); return !v }))
  useEffect(() => setOver(false), [page, snug])
  useEffect(() => {
    if (!over) return undefined
    const f = (e) => { if (e.key === "Escape" && !document.querySelector(".ty-pop, .ty-ask, .ty-lit, .tys-pop")) { e.preventDefault(); e.stopPropagation(); setOver(false) } }
    document.addEventListener("keydown", f, true)
    return () => document.removeEventListener("keydown", f, true)
  }, [over])
  // Işık adım adım sayfa değiştirebilir: karşılaştırma ışığın yandığı andaki değil, o anki sayfayla yapılır
  const now = useRef(page)
  useEffect(() => { now.current = page }, [page])
  // Işık gezerken plan değişebilir: eylem basıldığı andaki öneriyle çalışır, kendiliğinden çözülen öneri atlanır
  const live = useRef(tyro)
  useEffect(() => { live.current = tyro }, [tyro])
  const route = useCallback((steps) => light(steps.map((s) => ({ ...s, ...freshStep(s, live), before: s.page || s.before ? () => { if (s.page && s.page !== now.current) onGo(s.page); s.before?.() } : undefined }))), [light, onGo])
  const guide = useCallback(() => { learnt(); route(tour) }, [learnt, route, tour])
  const shine = useCallback(() => {
    const list = fresh.length ? fresh : tyro
    if (!list.length) return
    route(list)
    const ids = [...new Set([...seen, ...list.map((s) => s.id)])]
    setSeen(ids); write(seenKey, ids)
  }, [fresh, tyro, route, seen, seenKey])
  useKeys({ "mod+k": () => setAsking((v) => !v), "mod+b": toggle, t: () => shine() })
  const name = nav.find((n) => n.id === page)?.label
  const trail = crumbs ?? [{ label: name }]
  // Sekme başlığı: bulunulan yer önce, uygulamanın adı sonra
  const here = trail.at(-1)?.label
  useEffect(() => { document.title = typeof here === "string" && here ? `${here} · ${APP_TITLE}` : APP_TITLE }, [here])
  const people = [
    ...(app === "admin" ? [] : [{ id: "yonetim", label: adminLabel(), icon: UserSettings01Icon, run: () => openTyroApp("admin") }]),
    { id: "tema", label: theme === "dark" ? tx("Aydınlık tema", "Light theme") : tx("Koyu tema", "Dark theme"), icon: theme === "dark" ? Sun03Icon : Moon02Icon, run: () => flip() },
    ...(phone && tour?.length ? [{ id: "tur", label: tx("Nasıl okunur?", "How to read it"), icon: ViewIcon, run: guide }] : []),
    ...menu,
  ]
  const orb = (size) => (
    <button type="button" className="ty-tyro" data-lit={fresh.length || undefined} data-tip={fresh.length ? tx(`TYRO ${fresh.length} şey gördü`, `TYRO noticed ${fresh.length}`) : "TYRO"} data-tip-k="T" aria-label={fresh.length ? tx(`TYRO, ${fresh.length} yeni içgörü`, `TYRO, ${fresh.length} new insights`) : "TYRO"} onClick={shine}>
      <Orb size={size} />
      {fresh.length > 0 && <span className="ty-tyro-dots"><i style={{ "--a": "-45deg" }} /></span>}
    </button>
  )
  const items = useMemo(() => {
    const pages = nav.map((n) => ({ id: `git-${n.id}`, group: tx("Git", "Go to"), label: n.label, icon: n.icon, run: () => onGo(n.id) }))
    if (tour?.length) pages.push({ id: "tur", group: tx("Yardım", "Help"), label: tx("Nasıl okunur?", "How to read it"), words: tx("tur yardım rehber ipucu nasıl kullanılır", "tour help guide"), icon: ViewIcon, deep: true, run: guide })
    const more = typeof ask?.items === "function" ? ask.items : null
    return more ? (q) => [...more(q), ...pages] : [...(ask?.items ?? []), ...pages]
  }, [nav, ask?.items, onGo, tour, guide])
  const bar = nav.filter((n) => n.bar).slice(0, 4)
  const mobile = bar.length ? bar : nav.slice(0, 4)
  // Telefonda sayfanın adı logonun altında durur ve bütün sayfaları açar: çubuğa sığmayanlar da burada
  const places = nav.flatMap((n, i) => [...(i && n.group && n.group !== nav[i - 1].group ? ["-"] : []), { id: `sayfa-${n.id}`, label: n.label, icon: n.icon, hint: tally(n.count), on: n.id === page, run: () => onGo(n.id) }])
  const tab = (n) => <button key={n.id} type="button" aria-current={n.id === page ? "page" : undefined} aria-label={n.label} data-tip={n.id === page ? undefined : n.label} onClick={() => onGo(n.id)}><Icon of={n.icon} size={21} /><span aria-hidden="true">{n.label}</span></button>
  const person = (
    <button type="button" className="ty-me" aria-label={me.name}>
      <Face name={me.name} photo={me.photo} size={30} tip={false} />
      <span className="ty-me-text"><b className="ty-cut">{me.name}</b><span className="ty-cut">{me.role}</span></span>
      <Icon of={MoreVerticalIcon} size={16} />
    </button>
  )
  return (
    <div className="ty ty-app" data-rail={rail || undefined} data-snug={snug || undefined} data-over={(snug && over) || undefined}>
      {/* Klavyeyle gezen, menüyü her sayfada baştan geçmez */}
      <button type="button" className="ty-skip" onClick={() => view.current?.focus()}>{tx("İçeriğe geç", "Skip to content")}</button>
      <aside className="ty-side" aria-label={tx("Menü", "Menu")}>
        <div className="ty-side-top">
          {rail ? <TyroAppSwitcher current={app} mark={26} /> : <><TyroBrandWord product={app} color="var(--ty-light)" /><TyroAppSwitcher current={app} /></>}
        </div>
        <nav className="ty-nav">
          {nav.map((n, i) => [
            n.group && n.group !== nav[i - 1]?.group ? <span key={`g${n.group}`} className="ty-nav-group">{n.group}</span> : null,
            <button key={n.id} type="button" className="ty-nav-item" aria-current={n.id === page ? "page" : undefined} data-light={`menu-${n.id}`} data-tip={rail ? n.label : undefined} onClick={() => onGo(n.id)}>
              <Icon of={n.icon} size={17} /><span>{n.label}</span>{n.count != null && n.count !== 0 && <b data-lit={n.lit || undefined}>{tally(n.count)}</b>}
            </button>,
          ])}
        </nav>
        <Menu items={people} side="top" label={tx("Hesap", "Account")} width="13.25rem">{person}</Menu>
      </aside>
      {snug && over && <div className="ty-veil" onPointerDown={() => setOver(false)} />}
      <main className="ty-paper">
        <header className="ty-top">
          <Button className="ty-side-toggle" kind="ghost" icon={SidebarLeft01Icon} tip={tx("Kenar çubuğu", "Sidebar")} tipKey="⌘B" onClick={toggle} />
          {phone
            ? <div className="ty-top-word"><div><TyroBrandWord product={app} color="var(--ty-light)" /><TyroAppSwitcher current={app} /></div><h1><Menu items={places} label={tx("Sayfalar", "Pages")}><button type="button">{name}<Icon of={ArrowDown01Icon} size={12} weight={2} /></button></Menu></h1></div>
            : <nav className="ty-crumbs" aria-label={tx("Konum", "Location")}>{trail.map((c, i) => { const In = i ? "span" : "h1", end = i === trail.length - 1; return [i > 0 && <i key={`s${i}`} aria-hidden="true">›</i>, <In key={i} aria-current={end ? "page" : undefined}>{end ? c.label : <button type="button" onClick={c.go}>{c.label}</button>}</In>] })}</nav>}
          <div className="ty-top-mid" />
          {actions && !phone && <div className="ty-top-acts">{actions}</div>}
          {ask && !phone && <button type="button" className="ty-askbar" onClick={() => setAsking(true)}><Icon of={Search01Icon} size={15} /><span>{tx("Sor", "Ask")}</span><kbd className="ty-kbd">{keyText("⌘K")}</kbd></button>}
          {ask && phone && <Button kind="ghost" icon={Search01Icon} aria-label={tx("Sor", "Ask")} onClick={() => setAsking(true)} />}
          {tour?.length > 0 && !phone && <Button className="ty-help" data-new={novice || undefined} kind="ghost" icon={HelpCircleIcon} tip={tx("Nasıl okunur?", "How to read it")} onAnimationEnd={learnt} onClick={guide} />}
          {orb(30)}
          {phone && <Menu items={people} align="end" label={tx("Hesap", "Account")}><button type="button" aria-label={me.name}><Face name={me.name} photo={me.photo} size={30} tip={false} /></button></Menu>}
        </header>
        <div ref={view} className="ty-view" tabIndex={-1} data-fit={fit || undefined} key={page}>{children}</div>
      </main>
      {phone && <nav className="ty-bar" aria-label={tx("Menü", "Menu")}>{mobile.slice(0, 2).map(tab)}{orb(44)}{mobile.slice(2).map(tab)}</nav>}
      <Ask app={app} open={asking} onClose={() => setAsking(false)} items={items} answer={ask?.answer} chips={ask?.chips} />
      <Toasts /><Tips />
    </div>
  )
}
const seenOf = (app) => `tyro${app}.gordu.v1`, tourOf = (app) => `tyro${app}.tur.v1`
/** Demo başa dönerken çağrılır: TYRO gördüklerini unutur, küre ve "?" yeniden ışıldar. Dönen işlev eskisini geri koyar. */
export function forgetLight(app) {
  const was = read(seenOf(app)) ?? [], knew = read(tourOf(app))
  const put = (ids, tour) => { write(seenOf(app), ids); write(tourOf(app), tour); dispatchEvent(new CustomEvent("tyro:gordu", { detail: { app, ids } })) }
  put([], 0)
  return () => put(was, knew)
}

/** "Baştan başla": bütün uygulamalarda aynı davranış. `reset` uygulamanın sıfırlaması; geri alma işlevini döner (yoksa `null`). */
export function startOver(app, reset) {
  const back = reset(), light = forgetLight(app)
  toast(tx("Demo başa döndü", "Demo reset"), { undo: () => { back?.(); light() } })
}

/** index.html'deki başlık: "tyro Forecast" */
const APP_TITLE = typeof document === "undefined" ? "" : document.title

const freshStep = (s, live) => {
  const list = () => (Array.isArray(live.current) ? live.current : [])
  if (!s.id || !list().some((x) => x.id === s.id)) return null
  const now = () => list().find((x) => x.id === s.id)
  return { gone: () => !now(), action: s.action && { ...s.action, run: () => (now() ?? s).action?.run() } }
}

export function Shell(props) {
  useEffect(() => { document.documentElement.dataset.tyApp = props.app }, [props.app])
  return <LightProvider><Frame {...props} /></LightProvider>
}
