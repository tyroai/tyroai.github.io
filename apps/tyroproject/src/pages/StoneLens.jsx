// Kilometre taşının ayrıntısı: her sayfada sağdan açılır (?tas=). Önce yolu: ilk plandan bugünkü plana, oradan olası güne. Tarih buradan değişir.
import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import { Button, Input, Lens, iso, linear, num, parseIso, pct, useSize } from "@tyro/ui"
import { PHASES, PROJECT, TODAY, TODAY_D, actions, dOf, dateAt, openProject, openStone, toWorkday, usePlan, when } from "@/state/index.js"
import { Swatch, days } from "@/look/parts.jsx"
import { Todo } from "./Overview.jsx"
import "./pages.css"

/** İlk plandan bugünkü plana atlayışlar; kesik çizgi olası güne kadar */
function Path({ t }) {
  const [ref, { w }] = useSize(), H = 136, base = 90, hops = t.trail, late = !t.done && t.p80 > t.d + 2, a = Math.min(hops[0].d, TODAY_D), z = Math.max(t.d, late ? t.p80 : t.d, TODAY_D), x = linear([a, Math.max(z, a + 7)], [14, w - 22]), from = x(hops[0].d), to = x(t.d)
  return <div ref={ref} className="pj-yolu" data-light={`tas-${t.id}`}>{w > 0 && <svg width={w} height={H} role="img" aria-label={`Plan ${when(t.d)}${late ? `, olası ${when(t.p80)}` : ""}`}>
    <line x1="0" x2={w} y1={base} y2={base} className="yol" />
    {hops.slice(1).map((q, i) => { const p = x(hops[i].d), r = x(q.d), h = Math.min(52, 16 + Math.abs(r - p) * 0.34); return <path key={i} d={`M${p} ${base - 8}Q${(p + r) / 2} ${base - h * 1.7} ${r} ${base - 10}`} className="atla" /> })}
    {late && <line x1={to} x2={x(t.p80)} y1={base} y2={base} className="olasi" />}
    <line x1={x(TODAY_D)} x2={x(TODAY_D)} y1={base - 16} y2={base + 16} className="bugun" />
    {hops.slice(0, -1).map((q, i) => <circle key={i} cx={x(q.d)} cy={base} r="5" className="eski" />)}
    {late && <circle cx={x(t.p80)} cy={base} r="6" className="belki" />}
    <rect x={to - 7} y={base - 7} width="14" height="14" rx="3" className="tas" transform={`rotate(45 ${to} ${base})`} />
    {t.slips > 0 && to - from > 96 && <text x={Math.max(0, from - 12)} y={base + 30}>İlk {when(t.first)}</text>}
    <text x={Math.min(w - 2, Math.max(30, to + 22))} y={base + 30} textAnchor="end" className="koyu">{when(t.d)}</text>
    {late && <><line x1={x(t.p80)} x2={x(t.p80)} y1="22" y2={base - 10} className="ip" /><text x={Math.min(w - 2, x(t.p80) + 24)} y="14" textAnchor="end" className="kirmizi">Olası {when(t.p80)}</text></>}
  </svg>}</div>
}
export function StoneLens({ id, onClose }) {
  const D = usePlan(), t = D.stone(id)
  if (!t) return null
  const p = PROJECT.get(t.pr), late = !t.done && t.p80 > t.d + 2, pulled = t.done ? 0 : D.impact(t.id, toWorkday(t.d + 7)).length - 1, tasks = D.tasks().filter((x) => x.pr === t.pr && x.k === t.k && !x.done), ties = [...t.before.map((b) => [b, "bunu bekliyoruz"]), ...t.after.map((b) => [b, "bizi bekliyor"])], move = (d) => actions.moveStone(t.id, toWorkday(d))
  return <Lens open id={id} onClose={onClose} width="26rem" title={t.name} sub={`${p.name}, ${PHASES[t.k].toLocaleLowerCase("tr")} aşaması`} mark={<Swatch id={t.pr} size={44} />}
    foot={<><Button onClick={() => openProject(p.id, "tarihler")}>Projeyi aç</Button><span style={{ flex: 1 }} />{late && <Button kind="ink" onClick={() => move(t.p80)}>Tarihi {when(t.p80)} yap</Button>}</>}>
    <Path t={t} />
    <div className="pj-uc">{(t.done ? [["İlk plan", when(t.first)], ["Tamamlandı", when(t.d)], ["Erteleme", t.slips ? `${num(t.slips)} kez` : "yok"]] : [["Planlanan", when(t.d)], ["Olası gün", when(t.p80), late], ["Gecikme olasılığı", pct(t.late)]]).map(([k, v, bad]) => <span key={k} data-t={bad ? "kotu" : undefined}><small>{k}</small><b>{v}</b></span>)}</div>
    {!t.done && <section className="pj-kisim"><h4>Tarihi değiştir{pulled > 0 && <small>bir hafta kayarsa {num(pulled)} tanesi daha kayar</small>}</h4><div className="pj-soz"><Button icon={ArrowLeft01Icon} tip="Bir hafta öne" aria-label="Bir hafta öne" disabled={t.d - 7 <= TODAY_D} onClick={() => move(t.d - 7)} /><Input type="date" aria-label="Planlanan gün" value={iso(dateAt(t.d))} min={iso(TODAY)} onChange={(v) => { const d = v && dOf(parseIso(v)); if (d && d > TODAY_D && d !== t.d) move(d) }} /><Button icon={ArrowRight01Icon} tip="Bir hafta sonraya" aria-label="Bir hafta sonraya" onClick={() => move(t.d + 7)} /></div></section>}
    {ties.length > 0 && <section className="pj-kisim"><h4>Bağlı kilometre taşları</h4><ul className="pj-esler">{ties.map(([b, w]) => { const o = D.stone(b.id); return <li key={b.id}><button type="button" onClick={() => openStone(b.id)}><span className="pj-iki"><b>{o.name}</b><small>{PROJECT.get(o.pr).name}, {w}</small></span><em data-t={b.room < 0 ? "kotu" : undefined}>{b.room < 0 ? `${-b.room} gün çakışıyor` : `${b.room} gün pay`}</em></button></li> })}</ul></section>}
    {tasks.length > 0 && <section className="pj-kisim"><h4>Önce bitmesi gerekenler<small>{num(tasks.length)} görev</small></h4><Todo list={tasks.slice(0, 4)} project={false} /></section>}
    {t.slips > 0 && <section className="pj-kisim"><h4>Neden ertelendi?</h4><ol className="pj-iz">{t.trail.slice(1).map((x, i) => <li key={i} data-son={i === t.trail.length - 2 || undefined}><i /><b>{when(x.d)}</b><span>{x.why ?? "Tarih değişti"}<small>{days(x.d - t.trail[i].d)}</small></span></li>)}</ol></section>}
  </Lens>
}
/** Aynı eksende plan ve olası gün: tablo satırında küçük yol */
export const Track = ({ t, from, to }) => { const x = (d) => `${Math.max(0, Math.min(100, ((d - from) / (to - from)) * 100))}%`, late = !t.done && t.p80 > t.d + 2; return <span className="pj-iz-yol" data-tip={t.done ? `${when(t.d)} tamamlandı` : `Plan ${when(t.d)}, olası ${when(t.p80)}`}>{TODAY_D > from && TODAY_D < to && <s style={{ left: x(TODAY_D) }} />}{late && <u style={{ left: x(t.d), width: `calc(${x(t.p80)} - ${x(t.d)})` }} />}<i className="pj-tas" data-t={t.done ? "off" : t.tone} style={{ left: x(t.d) }} /></span> }
