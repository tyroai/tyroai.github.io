import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import Moon02Icon from "@hugeicons/core-free-icons/Moon02Icon"
import MoreVerticalIcon from "@hugeicons/core-free-icons/MoreVerticalIcon"
import Search01Icon from "@hugeicons/core-free-icons/Search01Icon"
import SidebarLeft01Icon from "@hugeicons/core-free-icons/SidebarLeft01Icon"
import Sun03Icon from "@hugeicons/core-free-icons/Sun03Icon"
import ViewIcon from "@hugeicons/core-free-icons/ViewIcon"
import { TyroBrandWord, TyroOrbMark } from "@tyro/brand/TyroBrand.jsx"
import { TyroAppSwitcher } from "@tyro/brand/TyroAppSwitcher.jsx"
import { Icon } from "./Icon.jsx"
import { Button, Face, Menu } from "./controls.jsx"
import { Orb } from "./Orb.jsx"
import { Ask } from "./Ask.jsx"
import { LightProvider, useLight } from "./Light.jsx"
import { Tips } from "./Tips.jsx"
import { toast, Toasts } from "./Toast.jsx"
import { useKeys, usePhone, useTheme } from "./lib/hooks.js"
import { tx } from "./lib/format.js"

const read = (k) => { try { return JSON.parse(localStorage.getItem(k) ?? "null") } catch { return null } }
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* özel pencere */ } }

/**
 * Uygulama kabuğu. Uygulamanın `main.jsx`i `<html data-ty-app="…">` ve temayı kurar (bkz. mount).
 * nav: [{ id, label, icon, count, lit, group, bar: true (mobil çubukta) }]
 * tyro: içgörüler [{ id, page, before, at, text, action }] → küre düğmesi ışık tutar; tour: aynı biçimde tx("Nasıl okunur?", "How to read it")
 * ask: { items, answer, chips } · crumbs: [{ label, go }] (son öğe sayfanın adı)
 * actions: üst şeritte sağda (telefonda görünmez: aynı komutlar `menu` ve `ask.items`te de olsun)
 * menu: kişi menüsüne ek satırlar · fit: sayfa kaymaz, çocuk tam boy
 */
function Frame({ app, me, nav, page, onGo, crumbs, actions, tyro = [], tour, ask, menu = [], fit, children }) {
  const [rail, setRail] = useState(() => read("tyro-rail") === true)
  const [asking, setAsking] = useState(false)
  const [theme, flip] = useTheme()
  const phone = usePhone()
  const { light } = useLight()
  const seenKey = seenOf(app)
  const [seen, setSeen] = useState(() => read(seenKey) ?? [])
  useEffect(() => {
    const on = (e) => { if (e.detail.app === app) setSeen(e.detail.ids) }
    addEventListener("tyro:gordu", on)
    return () => removeEventListener("tyro:gordu", on)
  }, [app])
  const fresh = tyro.filter((s) => !seen.includes(s.id))
  const toggle = () => setRail((v) => { write("tyro-rail", !v); return !v })
  // Işık adım adım sayfa değiştirebilir: karşılaştırma ışığın yandığı andaki değil, o anki sayfayla yapılır
  const now = useRef(page)
  useEffect(() => { now.current = page }, [page])
  // Işık gezerken plan değişebilir: eylem basıldığı andaki öneriyle çalışır, kendiliğinden çözülen öneri atlanır
  const live = useRef(tyro)
  useEffect(() => { live.current = tyro }, [tyro])
  const route = useCallback((steps) => light(steps.map((s) => ({ ...s, ...freshStep(s, live), before: s.page || s.before ? () => { if (s.page && s.page !== now.current) onGo(s.page); s.before?.() } : undefined }))), [light, onGo])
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
    { id: "tema", label: theme === "dark" ? tx("Aydınlık tema", "Light theme") : tx("Koyu tema", "Dark theme"), icon: theme === "dark" ? Sun03Icon : Moon02Icon, run: () => flip() },
    ...(tour?.length ? [{ id: "tur", label: tx("Nasıl okunur?", "How to read it"), icon: ViewIcon, run: () => route(tour) }] : []),
    ...menu,
  ]
  const Tyro = ({ size }) => (
    <button type="button" className="ty-tyro" data-lit={fresh.length || undefined} data-tip={fresh.length ? tx(`TYRO ${fresh.length} şey gördü`, `TYRO noticed ${fresh.length}`) : "TYRO"} data-tip-k="T" aria-label={tx(`TYRO, ${fresh.length} yeni içgörü`, `TYRO, ${fresh.length} new insights`)} onClick={shine}>
      <Orb size={size} />
      {fresh.length > 0 && <span className="ty-tyro-dots">{fresh.slice(0, 5).map((s, i, a) => <i key={s.id} style={{ "--a": `${-90 + (i - (a.length - 1) / 2) * 26}deg` }} />)}</span>}
    </button>
  )
  const items = useMemo(() => {
    const pages = nav.map((n) => ({ id: `git-${n.id}`, group: "Git", label: n.label, icon: n.icon, run: () => onGo(n.id) }))
    if (tour?.length) pages.push({ id: "tur", group: tx("Yardım", "Help"), label: tx("Nasıl okunur?", "How to read it"), words: tx("tur yardım rehber ipucu nasıl kullanılır", "tour help guide"), icon: ViewIcon, deep: true, run: () => route(tour) })
    const more = typeof ask?.items === "function" ? ask.items : null
    return more ? (q) => [...more(q), ...pages] : [...(ask?.items ?? []), ...pages]
  }, [nav, ask?.items, onGo, tour, route])
  const bar = nav.filter((n) => n.bar).slice(0, 4)
  const mobile = bar.length ? bar : nav.slice(0, 4)
  // Telefonda alt çubuğa sığmayan sayfalar kişi menüsünün başında
  const rest = nav.filter((n) => !mobile.includes(n)).map((n) => ({ id: `sayfa-${n.id}`, label: n.label, icon: n.icon, on: n.id === page, run: () => onGo(n.id) }))
  const Tab = (n) => <button key={n.id} type="button" aria-current={n.id === page ? "page" : undefined} aria-label={n.label} data-tip={n.label} onClick={() => onGo(n.id)}><Icon of={n.icon} size={21} /></button>
  const person = (
    <button type="button" className="ty-me" aria-label={me.name}>
      <Face name={me.name} photo={me.photo} size={30} tip={false} />
      <span className="ty-me-text"><b className="ty-cut">{me.name}</b><span className="ty-cut">{me.role}</span></span>
      <Icon of={MoreVerticalIcon} size={16} />
    </button>
  )
  return (
    <div className="ty ty-app" data-rail={rail || undefined}>
      <aside className="ty-side" aria-label={tx("Menü", "Menu")}>
        <div className="ty-side-top">
          {rail ? <TyroOrbMark size={24} /> : <><TyroBrandWord product={app} color="var(--ty-light)" /><TyroAppSwitcher current={app} /></>}
        </div>
        <nav className="ty-nav">
          {nav.map((n, i) => [
            n.group && n.group !== nav[i - 1]?.group ? <span key={`g${n.group}`} className="ty-nav-group">{n.group}</span> : null,
            <button key={n.id} type="button" className="ty-nav-item" aria-current={n.id === page ? "page" : undefined} data-light={`menu-${n.id}`} data-tip={rail ? n.label : undefined} onClick={() => onGo(n.id)}>
              <Icon of={n.icon} size={17} /><span>{n.label}</span>{n.count != null && n.count !== 0 && <b data-lit={n.lit || undefined}>{n.count}</b>}
            </button>,
          ])}
        </nav>
        <Menu items={people} side="top" label="Hesap" width="13.25rem">{person}</Menu>
      </aside>
      <main className="ty-paper">
        <header className="ty-top">
          <Button className="ty-side-toggle" kind="ghost" icon={SidebarLeft01Icon} tip={tx("Kenar çubuğu", "Sidebar")} tipKey="⌘B" onClick={toggle} />
          <div className="ty-top-word"><TyroBrandWord product={app} color="var(--ty-light)" /><TyroAppSwitcher current={app} /></div>
          <nav className="ty-crumbs" aria-label={tx("Konum", "Location")}>{trail.map((c, i) => [i > 0 && <i key={`s${i}`}>›</i>, i === trail.length - 1 ? <span key={i} aria-current="page">{c.label}</span> : <button key={i} type="button" onClick={c.go}>{c.label}</button>])}</nav>
          <div className="ty-top-mid" />
          {actions && !phone && <div className="ty-top-acts">{actions}</div>}
          {ask && !phone && <button type="button" className="ty-askbar" onClick={() => setAsking(true)}><Icon of={Search01Icon} size={15} /><span>Sor</span><kbd className="ty-kbd">⌘K</kbd></button>}
          {ask && phone && <Button kind="ghost" icon={Search01Icon} aria-label={tx("Sor", "Ask")} onClick={() => setAsking(true)} />}
          <Tyro size={30} />
          {phone && <Menu items={rest.length ? [...rest, "-", ...people] : people} align="end" label="Hesap"><button type="button" aria-label={me.name}><Face name={me.name} photo={me.photo} size={30} tip={false} /></button></Menu>}
        </header>
        <div className="ty-view" data-fit={fit || undefined} key={page}>{children}</div>
      </main>
      {phone && <nav className="ty-bar" aria-label={tx("Menü", "Menu")}>{mobile.slice(0, 2).map(Tab)}<Tyro size={44} />{mobile.slice(2).map(Tab)}</nav>}
      <Ask open={asking} onClose={() => setAsking(false)} items={items} answer={ask?.answer} chips={ask?.chips} />
      <Toasts /><Tips />
    </div>
  )
}
const seenOf = (app) => `tyro${app}.gordu.v1`
/** Demo başa dönerken çağrılır: TYRO gördüklerini unutur, küre yeniden ışıldar. Dönen işlev eski listeyi geri koyar. */
export function forgetLight(app) {
  const was = read(seenOf(app)) ?? []
  const put = (ids) => { write(seenOf(app), ids); dispatchEvent(new CustomEvent("tyro:gordu", { detail: { app, ids } })) }
  put([])
  return () => put(was)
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
