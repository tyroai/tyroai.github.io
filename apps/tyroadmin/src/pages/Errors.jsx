// Hatalar: aynı hata tek satır. Liste (kaç kez, kaç kişi, ne zaman), günler (hangi gün ne oldu), uygulamalar (hangisi sağlam).
import { useState } from "react"
import CheckmarkCircle02Icon from "@hugeicons/core-free-icons/CheckmarkCircle02Icon"
import { Button, day, dayLong, Face, Faces, go, Icon, iso, num, rel, useSize } from "@tyro/ui"
import { Card, Export, marks, None, Page, Table } from "@tyro/ui/look.jsx"
import { SiftBar } from "@tyro/ui/work.jsx"
import { app as appOf, APPS, assign, errorApps, errorDays, errors, freeHand, openErrors, PANEL, say, STATES, userOf, useSel } from "@/state/index.js"
import { finder, setQuery, useLook, useSift } from "@/state/route.js"
import { useHint } from "@/state/insights.jsx"
import { toWhom } from "@/state/words.js"
import { AppMark, Here } from "@/look/parts.jsx"
import "./Errors.css"

const LOOKS = [{ id: "liste", label: "Liste" }, { id: "gunler", label: "Günler" }, { id: "uygulamalar", label: "Uygulamalar" }]
export const TONE = { yeni: "kotu", bakiliyor: "uyari", cozuldu: "iyi" }
export const ErrorState = ({ e }) => <span className="fv-durum" data-t={TONE[e.state]} data-tip={e.again ? "Çözüldü denmişti, yeniden oldu" : undefined}>{e.again ? "Yineledi" : STATES[e.state]}</span>
/** 30 günün küçük sütunları: uygulamanın ışığında, hiç olmayan gün ince çizgi */
export function Days({ data, app, w = 132, h = 30 }) { const top = Math.max(...data, 1), s = w / data.length; return <svg className="ht-gunler" width={w} height={h} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" style={{ "--u": appOf(app).tone }} aria-hidden="true">{data.map((v, i) => { const y = v ? Math.max(4, (v / top) * h) : 1.5; return <rect key={i} x={i * s + 0.6} width={s - 1.2} y={h - y} height={y} rx={v ? 1.4 : 0.7} data-v={v || undefined} /> })}</svg> }

export function Errors() {
  const [look, setLook] = useLook("hatalar", LOOKS), all = useSel(errors), open = useSel(openErrors), sift = useSift(), hint = useHint("hata"), ok = finder(sift.q)
  const rows = all.filter((e) => ok(e.title, e.what, appOf(e.app).name, e.page, userOf(e.owner)?.name ?? "") && (!sift.app || e.app === sift.app) && (!sift.durum || (sift.durum === "acik" ? e.state !== "cozuldu" : e.state === sift.durum)) && (!sift.kim || (sift.kim === "yok" ? !e.owner : e.owner === sift.kim))).sort((a, b) => (a.state === "cozuldu") - (b.state === "cozuldu") || b.last - a.last)
  const owners = [...new Set(all.map((e) => e.owner).filter(Boolean))].map(userOf)
  return (
    <Page name="Hatalar" sub={`${open.length} tanesi açık`} looks={LOOKS} look={look} onLook={setLook} flow={look !== "liste"} hint={look === "liste" && !sift.on ? hint : null}
      acts={<Export file="tyro hatalar" sheet="Hatalar" columns={[{ title: "Hata", key: "title", width: 36 }, { title: "Uygulama", get: (e) => appOf(e.app).name, width: 18 }, { title: "Kaç kez", key: "n", width: 10 }, { title: "Kaç kişi", get: (e) => e.people.length, width: 10 }, { title: "İlk", get: (e) => new Date(e.first), width: 18 }, { title: "Son", get: (e) => new Date(e.last), width: 18 }, { title: "Durum", get: (e) => STATES[e.state], width: 12 }, { title: "Sorumlu", get: (e) => userOf(e.owner)?.name ?? "", width: 22 }]} rows={rows} />}
      bar={look !== "uygulamalar" && <SiftBar sift={sift} find="Hata, sayfa, sorumlu" hits={(t) => all.filter((e) => finder(t)(e.title, e.page)).slice(0, 6).map((e) => ({ id: e.id, label: e.title, kind: appOf(e.app).short, mark: <AppMark id={e.app} size={22} tip={false} />, run: () => go(`hatalar/${e.id}`) }))} picks={[{ key: "app", label: "Uygulama", all: "Bütün uygulamalar", options: [...APPS, PANEL].filter((a) => all.some((e) => e.app === a.id)).map((a) => ({ id: a.id, label: a.short })) }, { key: "durum", label: "Durum", all: "Her durum", options: [{ id: "acik", label: "Açık olanlar", hint: open.length }, ...Object.entries(STATES).map(([id, label]) => ({ id, label, hint: all.filter((e) => e.state === id).length }))] }, { key: "kim", label: "Sorumlu", all: "Herkes", options: [{ id: "yok", label: "Sahipsiz" }, ...owners.map((u) => ({ id: u.id, label: u.name }))] }]} />}>
      {look === "uygulamalar" ? <ByApp /> : !rows.length ? <Card><None onClear={sift.clear} /></Card> : look === "liste" ? <List rows={rows} /> : <ByDay rows={rows} pick={sift.gun} />}
    </Page>
  )
}

/** Sorumlu: yüz, yoksa tek dokunuşla en boş kişiye ver */
function Owner({ e, i = 0 }) {
  if (e.owner) return <span className="ht-sahip"><Face name={userOf(e.owner).name} size={26} tip={false} />{userOf(e.owner).first}</span>
  const u = userOf(freeHand(i))
  return e.state === "cozuldu" ? <span className="ad-soluk">–</span> : <Button size="sm" tip={`${u.name}, üstünde en az iş olan`} onClick={(x) => { x.stopPropagation(); say(`${u.first} bakıyor`, assign(e, u.id)) }}>{toWhom(u.first)} ver</Button>
}
function List({ rows }) {
  const lone = rows.filter((e) => !e.owner && e.state !== "cozuldu")
  return <Card light="liste" className="ht-liste"><Table min={62} label="Hatalar" rows={rows} onPick={(e) => go(`hatalar/${e.id}`)} columns={[
    { key: "title", title: "Hata", width: "32%", get: (e) => e.title, render: (e) => <span className="fw-kim" data-bitti={e.state === "cozuldu" || undefined}><AppMark id={e.app} size={36} tip={false} /><span><b>{e.title}{e.here && <> <Here /></>}</b><small>{appOf(e.app).short}, {e.page}</small></span></span> },
    { key: "n", title: "Kaç kez", right: true, width: "8%", get: (e) => e.n, render: (e) => <strong className="ht-sayi">{num(e.n)}</strong> },
    { key: "people", title: "Kimde", width: "14%", get: (e) => e.people.length, render: (e) => <Faces people={e.people.map(userOf)} max={3} size={26} /> },
    { key: "days", title: "Son 30 gün", sort: false, width: "13%", get: (e) => e.n, render: (e) => <Days data={e.days} app={e.app} w={118} h={28} /> },
    { key: "last", title: "Son olduğu", width: "11%", get: (e) => -e.last, render: (e) => <span data-tip={`İlk kez ${day(new Date(e.first))}`}>{rel(new Date(e.last))}</span> },
    { key: "owner", title: "Sorumlu", width: "12%", get: (e) => userOf(e.owner)?.name ?? "", render: (e) => <Owner e={e} i={Math.max(0, lone.indexOf(e))} /> },
    { key: "state", title: "Durum", width: "10%", get: (e) => STATES[e.state], render: (e) => <ErrorState e={e} /> },
  ]} /></Card>
}

// ── Günler: her gün bir sütun, uygulamalar kendi renginde üst üste ──
function ByDay({ rows, pick }) {
  const ids = new Set(rows.map((e) => e.id)), days = useSel(errorDays).map((x) => { const list = x.list.filter((e) => ids.has(e.id)); return { ...x, list } }), at = (i) => days[i].list.map((e) => ({ e, n: e.days[i] })).sort((a, b) => APPS.findIndex((p) => p.id === a.e.app) - APPS.findIndex((p) => p.id === b.e.app)), sum = (i) => days[i].list.reduce((a, e) => a + e.days[i], 0)
  const [ref, { w }] = useSize(), [hot, set] = useState(null), last = days.reduce((a, d, i) => (d.list.length ? i : a), days.length - 1), sel = Math.max(0, pick ? days.findIndex((d) => iso(d.d) === pick) : last), H = 300, L = 30, B = 30, top = Math.max(...days.map((_, i) => sum(i)), 1), step = (w - L) / days.length, bw = Math.min(26, step * 0.66), scale = (H - B - 20) / top, used = APPS.filter((a) => rows.some((e) => e.app === a.id)), on = at(sel)
  return <div className="ht-dikey">
    <Card name="Hangi gün ne oldu?" light="gunler" side={<ul className="ad-lej">{used.map((a) => <li key={a.id}><AppMark id={a.id} size={20} tip={false} />{a.short}</li>)}</ul>}><div ref={ref} className="ht-sutun" style={{ height: H }} onMouseLeave={() => set(null)}>{w > 0 && <>
      <svg width={w} height={H} aria-hidden="true">{marks(top, 4).filter((v) => Number.isInteger(v)).map((v) => <g key={v}><line x1={L} x2={w} y1={H - B - v * scale} y2={H - B - v * scale} className="fv-izgara" /><text x={L - 10} y={H - B - v * scale + 4} textAnchor="end" className="fv-eks">{v}</text></g>)}
        <rect x={L + step * (sel + 0.5) - bw / 2 - 5} width={bw + 10} y={4} height={H - B - 2} rx="9" fill="var(--fv-wash)" />
        {days.map((d, i) => { let y = H - B; return <g key={i} opacity={hot != null && hot !== i ? 0.5 : 1}>{at(i).map(({ e, n }) => { const h = n * scale; y -= h; return <rect key={e.id} x={L + step * (i + 0.5) - bw / 2} y={y + 1} width={bw} height={Math.max(2, h - 2)} rx={Math.min(5, h / 2.2)} fill={appOf(e.app).tone} opacity={e.state === "cozuldu" ? 0.42 : 1} /> })}</g> })}
        {days.map((d, i) => (days.length - 1 - i) % (step < 14 ? 10 : 5) === 0 && <text key={i} x={i === days.length - 1 ? Math.min(L + step * (i + 0.5), w - 22) : L + step * (i + 0.5)} y={H - 8} textAnchor="middle" className="fv-eks" data-on={i === sel || undefined}>{i === days.length - 1 ? "Bugün" : day(d.d)}</text>)}</svg>
      <div className="fv-hits" style={{ left: L, right: 0 }}>{days.map((d, i) => <button key={i} type="button" aria-pressed={i === sel} aria-label={`${day(d.d)}: ${sum(i)} kez`} data-tip={`${day(d.d)} · ${sum(i) ? `${sum(i)} kez` : "hata yok"}`} onMouseEnter={() => set(i)} onClick={() => setQuery({ gun: iso(d.d) })} />)}</div>
    </>}</div></Card>
    <Card name={sel === days.length - 1 ? "Bugün" : dayLong(days[sel].d)} light="gun" side={<span className="ad-soluk">{on.length ? `${on.length} hata, ${sum(sel)} kez` : ""}</span>}>{on.length ? <ul className="ad-satirlar ht-gun">{[...on].sort((a, b) => b.n - a.n).map(({ e, n }) => <li key={e.id}><button type="button" className="fw-kim" onClick={() => go(`hatalar/${e.id}`)}><AppMark id={e.app} size={36} tip={false} /><span><b>{e.title}</b><small>{e.what}</small></span></button><Faces people={[...new Set(e.hits.filter((h) => iso(new Date(h.at)) === iso(days[sel].d)).map((h) => h.who))].map(userOf)} max={4} size={26} /><strong className="ht-sayi">{n} kez</strong><ErrorState e={e} /></li>)}</ul> : <p className="fw-bos">Bu gün hata olmadı</p>}</Card>
  </div>
}

// ── Uygulamalar: hangisi sağlam, hangisinde iş var ──
function ByApp() {
  const list = useSel(errorApps), all = [...APPS, PANEL].map((a) => ({ a, x: list.find((e) => e.app === a.id) })).filter(({ a, x }) => x || a.id !== "admin").sort((p, q) => (q.x?.open ?? 0) - (p.x?.open ?? 0) || (q.x?.rate ?? 0) - (p.x?.rate ?? 0))
  return <div className="ht-uyg" data-light="kartlar">{all.map(({ a, x }) => <Card key={a.id} className="ht-kart"><header><AppMark id={a.id} size={42} tip={false} /><div><h3>{a.short}</h3></div>{x?.open ? <span className="fv-durum" data-t="uyari">{x.open} açık</span> : <span className="ht-saglam" data-tip="Açık hata yok"><Icon of={CheckmarkCircle02Icon} size={22} /></span>}</header>
    <p className="ht-oran"><strong>{x ? num(x.rate, 1) : "0"}</strong><small>kez, 100 oturumda</small></p>
    {x && <><Days data={x.days} app={a.id} w={320} h={44} /><ul>{x.list.slice(0, 3).map((e) => <li key={e.id} data-bitti={e.state === "cozuldu" || undefined}><button type="button" onClick={() => go(`hatalar/${e.id}`)}><i data-t={TONE[e.state]} /><span>{e.title}</span><em>{e.n}</em></button></li>)}</ul></>}</Card>)}</div>
}
