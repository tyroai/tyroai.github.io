// Panelin küçük parçaları: uygulama işareti, düzey, düzey seçici, kişi hücresi, dağılım, ön izleme penceresi.
import { useRef, useState } from "react"
import { Button, Face, Lens, num, Pop } from "@tyro/ui"
import { app as appOf, canGive, LEVEL, level, nameOf, stateOf, STATE_NAMES, userOf } from "@/state/index.js"
import "./look.css"

// Her uygulama işini anlatan küçük bir çizimle tanınır (20 × 20)
const DRAW = {
  tyro: <><circle cx="10" cy="10" r="7.300" /><path d="M7.700 9.300v2M12.300 9.300v2" /></>,
  forecast: <><path d="M2.500 14.500c3-.2 3.700-7.300 7-7.300 2.800 0 3 3.600 5 3.600" /><circle cx="16.600" cy="9" r="1.300" /></>,
  stock: <><path d="M3.500 11.200h5.800V17H3.500zM10.700 11.200h5.800V17h-5.800zM7.100 4h5.800v5.800H7.100z" /></>,
  project: <path d="M3 6.500c4.500 0 4.500 7 9 7h5M3 13.500c4.500 0 4.500-7 9-7h5M3 10h3.200M13.800 10H17" />,
  franchise: <><circle cx="10" cy="4.800" r="2" /><circle cx="4.600" cy="14.600" r="2" /><circle cx="15.400" cy="14.600" r="2" /><path d="m9 6.700-3.400 6M11 6.700l3.400 6M6.800 14.600h6.400" /></>,
  ticket: <path d="M3 6.200h14v2.500a1.500 1.500 0 0 0 0 2.700v2.400H3v-2.400a1.500 1.500 0 0 0 0-2.700zM11.800 6.500v1.300M11.800 9.400v1.300M11.800 12.300v1.300" />,
  sign: <path d="M2.800 13.400c2.400-1 5.600-8.600 7-8.100 1.600.6-3.500 8.600-1.700 8.800 1.400.1 2.200-3.300 3.300-3.200.9.100.1 2.400 1.200 2.500 1 .1 1.500-1.300 4.400-1.400M3 16.800h14" />,
  trade: <path d="M3.200 11.500h13.600l-2 4.200H5.200zM6.500 11.500V7.800h7v3.700M10 7.800V4.300M2.500 17.600c1.300-.9 2.500-.9 3.800 0s2.500.9 3.700 0 2.500-.9 3.800 0 2.400.9 3.700 0" />,
  admin: <path d="M10 2.800 4 5v4.600c0 3.700 2.500 6.300 6 7.600 3.500-1.300 6-3.900 6-7.600V5zM7.600 9.800l1.800 1.800 3.200-3.500" />,
}
/** size: piksel · full: dolu ışık · off: kapalı */
export const AppMark = ({ id, size = 28, full, off, tip = true }) => <span className="ad-im" style={{ "--u": appOf(id).tone, "--s": `${size / 16}rem` }} data-dolu={full || undefined} data-sonuk={off || undefined} data-tip={tip ? appOf(id).name : undefined} role="img" aria-label={appOf(id).name}><svg viewBox="0 0 20 20" aria-hidden="true">{DRAW[id] ?? DRAW.admin}</svg></span>

const SIGN = { gorur: <><path d="M1.800 8S4.200 3.900 8 3.900 14.200 8 14.200 8 11.800 12.100 8 12.100 1.800 8 1.800 8Z" /><circle cx="8" cy="8" r="1.900" /></>, duzenler: <path d="m9.700 3.900 2.400 2.400M3 13l.6-2.900 7-7a1.200 1.200 0 0 1 1.700 0l.6.600a1.200 1.200 0 0 1 0 1.700l-7 7z" />, yonetir: <path d="m2.400 4.800 2.700 2.700L8 3.200l2.900 4.300 2.700-2.700-1.100 7.400h-9z" /> }
export const LevelSign = ({ l }) => (SIGN[l] ? <svg viewBox="0 0 16 16" aria-hidden="true">{SIGN[l]}</svg> : null)
/** Düzey işareti. tip verilmezse adı okunur */
export const Level = ({ l, app, special, small, tip }) => <span className="ad-dz" data-l={l} data-ozel={special || undefined} data-s={small ? "kucuk" : undefined} style={{ "--u": appOf(app).tone }} data-tip={tip} role="img" aria-label={`${level(l).label}${special ? ", özel" : ""}`}><LevelSign l={l} /></span>
/** Gösterge: dört düzey ve özel işareti */
export const LevelKey = ({ special = true }) => <ul className="ad-lej">{LEVEL.slice(1).map((x) => <li key={x.id}><Level l={x.id} app="admin" small />{x.label}</li>)}<li><Level l="yok" app="admin" small />Yok</li>{special && <li data-tip="Kişinin rolünden farklı verilmiş"><i className="ad-ozel" />Özel</li>}</ul>

/** Dört düğmeli düzey seçimi: lock doluysa kilitli ve nedeni ipucunda */
export function LevelRow({ value, app, onChange, lock, label, compact }) {
  const move = (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); const n = LEVEL[Math.max(0, Math.min(3, LEVEL.findIndex((x) => x.id === value) + d))]; if (canGive(app, n.id)) onChange(n.id) }
  return <div className="ad-dort" data-dar={compact || undefined} role="radiogroup" aria-label={label ?? appOf(app).name} style={{ "--u": appOf(app).tone }} data-tip={lock || undefined} onKeyDown={lock ? undefined : move}>{LEVEL.map((x) => { const no = !!lock || !canGive(app, x.id); return <button key={x.id} type="button" role="radio" aria-checked={value === x.id} tabIndex={value === x.id || (!value && x.id === "yok") ? 0 : -1} data-l={x.id} aria-label={x.label} disabled={no && value !== x.id} data-tip={lock ? undefined : canGive(app, x.id) ? (compact ? x.label : x.does) : "Ana uygulama kimseye kapanmaz"} onClick={() => !no && value !== x.id && onChange(x.id)}>{compact && x.id === "yok" ? <i /> : <LevelSign l={x.id} />}{(!compact || value === x.id) && x.label}</button> })}</div>
}
/** Hücreye basınca açılan seçim. at: { el, title, sub, app, value, base, lock } */
export function LevelPop({ at, onClose, onPick }) {
  return <Pop anchor={{ current: at?.el }} open={!!at} onClose={onClose} align="center" label={at?.title}>{at && <div className="ad-sec">
    <p>{at.title}<small>{at.lock ?? at.sub}</small></p>
    {[...LEVEL].reverse().map((x) => <button key={x.id} type="button" aria-pressed={at.value === x.id} disabled={!!at.lock || !canGive(at.app, x.id)} onClick={() => { onClose(); if (x.id !== at.value) onPick(x.id) }}><Level l={x.id} app={at.app} /><span><b>{x.label}</b><small>{canGive(at.app, x.id) ? x.does : "Ana uygulama kimseye kapanmaz"}</small></span>{at.base === x.id && <small data-tip="Rolünün verdiği düzey">Rolü</small>}</button>)}
  </div>}</Pop>
}
/** Kimde hangi düzey: { yonetir: n, duzenler: n, gorur: n } */
export const Spread = ({ app, n, total, tip }) => <span className="ad-yay" style={{ "--u": appOf(app).tone }} data-tip={tip ?? `Yönetir ${n.yonetir} · Düzenler ${n.duzenler} · Görür ${n.gorur}`}>{["yonetir", "duzenler", "gorur"].map((l) => n[l] > 0 && <i key={l} data-l={l} style={{ width: `${(n[l] / total) * 100}%` }} />)}</span>

/** Kişi hücresi: yüz, ad, alt satır; onClick verilirse düğme */
export function Who({ id, sub, size = 32, onClick, tag }) {
  const u = userOf(id), In = onClick ? "button" : "span"
  if (!u) return <span className="ad-soluk">Kadroda yok</span>
  return <In type={onClick ? "button" : undefined} className="fw-kim ad-kisi" data-off={u.off || undefined} onClick={onClick}><Face name={u.name} size={size} tip={false} /><span><b>{u.name}{tag}</b>{sub !== null && <small>{sub ?? u.title}</small>}</span></In>
}
export const AppName = ({ id, sub, size = 30, onClick }) => { const a = appOf(id), In = onClick ? "button" : "span"; return <In type={onClick ? "button" : undefined} className="fw-kim" onClick={onClick}><AppMark id={id} size={size} tip={false} /><span><b>{a.short}</b>{sub !== null && <small>{sub ?? a.does}</small>}</span></In> }
const TONE = { icinde: "iyi", etkin: undefined, uzak: "uyari", davet: "yeni", pasif: undefined }
export const UserState = ({ u }) => <span className="fv-durum" data-t={TONE[stateOf(u)]}>{stateOf(u) === "icinde" && <i className="ad-can" aria-hidden="true" />}{STATE_NAMES[stateOf(u)]}</span>
export const Here = () => <span className="ad-bu" data-tip="Gerçek kayıt: bu tarayıcıdan geliyor">Bu tarayıcı</span>

/**
 * Ön izleme: toplu iş yapılmadan önce kimde ne değişeceği. const [node, ask] = useConfirm()
 * ask({ title, text, plan: { rows, people, kept, locked }, label, run }) · rows boşsa `none` yazar
 */
export function useConfirm() {
  const [x, set] = useState(null), busy = useRef(false)
  const close = () => set(null)
  const go = () => { if (busy.current) return; busy.current = true; x.run(); set(null); setTimeout(() => { busy.current = false }, 0) }
  const groups = x ? [...x.plan.rows.reduce((m, r) => { const k = `${r.app}|${r.from}|${r.to}`; m.has(k) ? m.get(k).push(r) : m.set(k, [r]); return m }, new Map())].sort((a, b) => b[1].length - a[1].length) : []
  const n = x?.plan.people.length ?? 0, kept = x?.plan.kept?.length ?? 0
  return [<Lens key="on" open={!!x} onClose={close} id={x?.title} title={x?.title} sub="Ön izleme" foot={x && <div className="ad-ayak"><Button kind="ghost" onClick={close}>Vazgeç</Button><Button kind="ink" disabled={!n && !x.always} onClick={go}>{x.label ?? "Uygula"}</Button></div>}>{x && <div className="ad-on">
    <div className="ad-on-sayi"><strong>{num(n)}</strong><span>{n ? "kişi etkilenecek" : x.none ?? "Kimsenin erişimi değişmeyecek"}</span></div>
    {x.text && <p>{x.text}</p>}
    {groups.length > 0 && <ul className="ad-on-liste">{groups.slice(0, 12).map(([k, rs]) => { const r = rs[0]; return <li key={k}><AppMark id={r.app} size={28} /><span>{appOf(r.app).short}<small className="ad-soluk"> · {rs.length} kişi</small></span><em>{level(r.from).label}<span aria-hidden="true">→</span><b>{level(r.to).label}</b></em></li> })}</ul>}
    {kept > 0 && <div className="ad-on-not">{kept} kişinin özel yetkisi olduğu gibi kalır.</div>}
    {x.plan.self && <div className="ad-on-not">Kendi yönetici rolün değişmez.</div>}
    {x.plan.locked > 0 && <div className="ad-on-not">{x.plan.locked} hücre kilitli, değişmeyecek.</div>}
    {n > 0 && <ul className="ad-on-kim">{x.plan.people.map((id) => <li key={id}><Face name={nameOf(id)} size={26} tip={false} />{nameOf(id)}<small className="ad-soluk">{userOf(id).title}</small></li>)}</ul>}
  </div>}</Lens>, set]
}
