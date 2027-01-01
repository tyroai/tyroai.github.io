// Bakıma alma: önce kaç kişinin giremeyeceği görünür, sonra kapanır. x: { id, note }
import { Area, Button, Field, Lens, num } from "@tyro/ui"
import { app as appOf, reach, say, setClosed } from "@/state/index.js"
import { AppMark } from "./parts.jsx"

export function CloseApp({ x, set }) {
  const a = x && appOf(x.id), n = x ? reach(x.id) : 0
  return <Lens open={!!x} onClose={() => set(null)} id={x?.id} title={a ? `${a.short} bakıma alınacak` : ""} sub="Ön izleme" mark={a && <AppMark id={a.id} size={34} />} foot={<div className="ad-ayak"><Button kind="ghost" onClick={() => set(null)}>Vazgeç</Button><Button kind="ink" onClick={() => { say(`${a.short} bakımda`, setClosed(x.id, x.note.trim())); set(null) }}>Bakıma al</Button></div>}>{x && <div className="ad-on">
    <div className="ad-on-sayi"><strong>{num(n)}</strong><span>kişi bir süre giremeyecek</span></div>
    <p>Uygulamayı açan herkes bakım kapısını ve notunu görür. Yetkiler değişmez.</p>
    <Field label="Not"><Area rows={3} value={x.note} placeholder="Akşam 19.00'da açılacak" onChange={(note) => set({ ...x, note })} /></Field>
  </div>}</Lens>
}
