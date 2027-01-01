// Hatanın kendi sayfası: günlük dille ne oldu, nasıl oldu, kimde oldu. Sorumlu ver, çözüldü de.
import Tick02Icon from "@hugeicons/core-free-icons/Tick02Icon"
import { Button, clock, day, Face, go, num, rel, Select, useSize } from "@tyro/ui"
import { Card } from "@tyro/ui/look.jsx"
import { Detail } from "@tyro/ui/work.jsx"
import { app as appOf, assign, CREW, DEVICES, errorOf, openErrors, say, setError, TODAY, userOf, useSel } from "@/state/index.js"
import { setQuery } from "@/state/route.js"
import { AppMark, Here, Who } from "@/look/parts.jsx"
import { Days, ErrorState } from "./Errors.jsx"
import "./Errors.css"

const cap = (t) => t[0].toLocaleUpperCase("tr") + t.slice(1), DAY = 864e5
/** Gün × saat: her yüz bir kez. Sabah mı, belli bir günde mi oluyor, tek bakışta */
function When({ e }) {
  const [ref, { w, h }] = useSize(), t1 = TODAY.getTime(), t0 = Math.min(new Date(e.first).setHours(0, 0, 0, 0), t1 - 4 * DAY), n = Math.round((t1 - t0) / DAY) + 1, hr = e.hits.map((x) => new Date(x.at).getHours()), from = Math.min(8, ...hr), to = Math.max(18, ...hr.map((v) => v + 1)), L = 54, B = 28, X = (d) => L + ((d + 0.5) / n) * (w - L), Y = (v) => 14 + ((v - from) / (to - from)) * (h - B - 26), every = Math.ceil(n / Math.max(2, Math.floor((w - L) / 78)))
  const size = 26, spots = []
  // Aynı saatte olanlar yan yana açılır: hiçbiri ötekinin arkasında kalmaz
  if (w) for (const x of e.hits.slice(0, 60)) { const d = new Date(x.at), u = userOf(x.who); if (!u) continue; const mid = X(Math.floor((x.at - t0) / DAY)), top = Y(d.getHours() + d.getMinutes() / 60); let left = mid; for (let k = 0; k < 9; k++) { left = mid + Math.ceil(k / 2) * (k % 2 ? 1 : -1) * (size + 2); if (!spots.some((o) => Math.hypot(o.left - left, o.top - top) < size)) break } spots.push({ x, d, u, left, top }) }
  return <div ref={ref} className="hs-an">{w > 0 && <><svg width={w} height={h} aria-hidden="true">{[from, Math.round((from + to) / 2), to].map((v) => <g key={v}><line x1={L} x2={w} y1={Y(v)} y2={Y(v)} className="fv-izgara" /><text x={L - 12} y={Y(v) + 4} textAnchor="end" className="fv-eks">{String(v).padStart(2, "0")}.00</text></g>)}{Array.from({ length: n }, (_, i) => (n - 1 - i) % every === 0 && <text key={i} x={X(i)} y={h - 6} textAnchor="middle" className="fv-eks">{t0 + i * DAY >= TODAY.getTime() ? "Bugün" : day(new Date(t0 + i * DAY))}</text>)}</svg>
    {spots.map(({ x, d, u, left, top }, i) => <button key={i} type="button" style={{ left, top }} data-tip={`${u.name} · ${day(d)} ${clock(d)}`} aria-label={`${u.name}, ${day(d)} ${clock(d)}`} onClick={() => go(`kullanicilar/${x.who}`)}><Face name={u.name} size={size} tip={false} /></button>)}</>}</div>
}

export function ErrorPage({ id }) {
  const e = useSel(errorOf, id), open = useSel(openErrors)
  if (!e) return null
  const fixed = e.state === "cozuldu", count = (w) => e.hits.filter((h) => h.who === w), load = (w) => open.filter((x) => x.owner === w).length, phones = e.hits.filter((h) => h.device !== "dizustu").length, span = Math.max(1, Math.round((e.last - e.first) / 864e5) + 1)
  return <Detail tall home="hatalar" setQuery={setQuery} className="hs-sayfa" mark={<AppMark id={e.app} size={64} tip={false} />} name={e.title} tags={<><ErrorState e={e} />{e.here && <Here />}</>} sub={`${appOf(e.app).name}, ${e.page}`}
    acts={<><Select kind="soft" align="end" label="Sorumlu" all="Sorumlusu yok" value={e.owner} options={CREW.map(userOf).map((u) => ({ id: u.id, label: u.name, hint: load(u.id) ? `${load(u.id)} iş` : "boş" }))} onChange={(w) => say(w ? `${userOf(w).first} bakıyor` : "Sorumlusu kaldırıldı", assign(e, w))} />
      {fixed ? <Button onClick={() => say("Yeniden açıldı", setError(e, e.owner ? "bakiliyor" : "yeni"))}>Yeniden aç</Button> : <Button kind="ink" icon={Tick02Icon} onClick={() => say("Çözüldü", setError(e, "cozuldu"))}>Çözüldü</Button>}</>}>
    <Card light="olculer"><div className="hs-olcu"><span><strong>{num(e.n)}</strong><small>kez</small></span><span><strong>{e.people.length}</strong><small>kişi</small></span><span><strong>{cap(rel(new Date(e.last)))}</strong><small>son kez, {clock(new Date(e.last))}</small></span><div className="hs-egri"><Days data={e.days} app={e.app} w={420} h={64} /><p><span>30 gün önce</span><span>Bugün</span></p></div></div></Card>
    <div className="hs-iki">
      <div className="hs-sol"><Card name="Ne oldu?" light="ne"><div className="hs-ne"><p>{e.what}</p><ol className="hs-adim" data-bitti={fixed || undefined}>{e.steps.map((s, i) => <li key={s}><i>{i + 1}</i>{s}</li>)}</ol><details className="hs-teknik"><summary>Teknik satır</summary><code>{e.tech}</code></details></div></Card>
      <Card name="Ne zaman oluyor?" light="zaman"><When e={e} /></Card></div>
      <Card name="Kimde oldu?" light="kimde" side={<span className="ad-soluk">{phones === e.n && !e.here ? "Yalnız telefonda" : `${span} günde`}</span>}><ul className="hs-kim">{[...e.people].sort((a, b) => count(b).length - count(a).length).map((w) => <li key={w}><button type="button" data-tip={DEVICES[count(w)[0].device]} onClick={() => go(`kullanicilar/${w}`)}><Who id={w} sub={day(new Date(count(w)[0].at))} /><em>{count(w).length} kez</em></button></li>)}</ul></Card>
    </div>
  </Detail>
}
