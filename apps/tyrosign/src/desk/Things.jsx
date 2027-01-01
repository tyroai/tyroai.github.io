// Masadaki nesneler: posta tableti, kartvizit, telefon, yaka kartı, isimlik. Hepsi aynı kimliği okur.
// Gece cihazlar da geceye geçer: ekran ışık verir, kâğıt lambayı bekler.
import { useMemo, useState } from "react"
import { portraitUrl } from "../brand/index.js"
import { through } from "../pages/Signature.dark.js"
import { signatureHtml } from "../signatures/index.js"
import { LiveSignature, LiveSurface } from "./Live.jsx"
import { Item, useDesk } from "./Item.jsx"
import { Strap } from "./Strap.jsx"

const Bars = ({ of }) => of.map((w, i) => <i key={i} className="sgm-bar" style={{ width: `${w}%` }} />)
const roleOf = (me) => (me.lang === "en" ? me.roleEn || me.role : me.role)

/** Posta: yazılmakta olan bir ileti, sonunda gerçek imza. Parçaya dokun → o parçanın düzenlemesi, başka yere → İmza */
export function MailThing() {
  const { me, go, dark } = useDesk(), night = useMemo(() => (dark ? through(signatureHtml(me), "apple", true) : undefined), [me, dark])
  return (
    <Item id="imza" light="imza" label="Posta imzası" what="her iletinin altında" z={24} gloss className="sgm-tab" open={{ label: "İmza", run: () => go("imza") }} onTap={(t) => { const p = t.closest?.("[data-part]")?.dataset.part; go(p ? `imza/${p}` : "imza") }}>
      <div className="sgm-screen">
        <header><i /><b>{me.lang === "en" ? "Your quote" : "Teklifiniz"}</b><span /></header>
        <div className="sgm-text"><Bars of={[22, 88, 94, 61, 90, 97, 44]} /></div>
        <LiveSignature identity={me} html={night} max={1.02} quiet />
      </div>
    </Item>
  )
}
/** Kartvizit: kalın kâğıt. Dokununca sayfası açılır, "Çevir" arkasını gösterir */
export function CardThing() {
  const { me, go, lamp } = useDesk(), [back, flip] = useState(false)
  const turn = () => { const o = lamp.get("kart"); o.up = 0.9; lamp.wake(); setTimeout(() => { o.up = 0; lamp.wake() }, 420); flip((v) => !v) }
  return (
    <Item id="kart" light="kart" label="Kartvizit" what="baskıya hazır kartın" z={15} gloss paper className="sgm-card" data-paper={me.paper} data-back={back || undefined} open={{ label: "Kartvizit", run: () => go("kartvizit") }} more={{ label: "Çevir", run: turn }} onTap={() => go("kartvizit")}>
      <div className="sgm-flip"><span><LiveSurface identity={me} surface="card-front" /></span><span><LiveSurface identity={me} surface="card-back" /></span></div>
    </Item>
  )
}
const SCREENS = ["Profil", "Gönderi", "Toplantı"]
/** Telefon: profil, gönderi, görüntülü görüşme. Dokununca o görselin sayfası açılır */
export function PhoneThing() {
  const { me, go, dark } = useDesk(), [at, set] = useState(0), open = () => go(`sosyal/${["cover", "post", "background"][at]}`), who = <><b>{me.name}</b><span>{roleOf(me)}</span></>
  const face = <img src={portraitUrl(me, { size: 160 })} alt="" />
  return (
    <Item id="telefon" light="telefon" label="Telefon" what="profil, gönderi ve toplantı görsellerin" z={28} gloss className="sgm-phone" open={{ label: "Sosyal", run: open }} more={{ label: SCREENS[(at + 1) % 3], run: () => set((v) => (v + 1) % 3) }} onTap={open}>
      <div className="sgm-screen" data-at={at}>
        <div className="sgm-app">
          <LiveSurface identity={me} dark={dark} surface="cover" className="sgm-cover" />
          <span className="sgm-avatar">{face}</span>
          <div className="sgm-who">{who}<small>{me.companyName}, {me.city}</small></div>
          <div className="sgm-pills"><i /><i /></div>
          <LiveSurface identity={me} dark={dark} surface="post" className="sgm-post" />
        </div>
        <div className="sgm-app">
          <div className="sgm-head"><span className="sgm-avatar">{face}</span><div className="sgm-who">{who}</div></div>
          <div className="sgm-text"><Bars of={[92, 70]} /></div>
          <LiveSurface identity={me} dark={dark} surface="post" />
          <div className="sgm-pills" data-small><i /><i /><i /></div>
          <div className="sgm-head"><i className="sgm-blank" /><div className="sgm-text"><Bars of={[60, 36]} /></div></div>
        </div>
        <div className="sgm-app" data-call>
          <div className="sgm-call"><LiveSurface identity={me} dark={dark} surface="background" /><span className="sgm-avatar">{face}</span></div>
          <div className="sgm-call" data-other><i className="sgm-blank" /></div>
          <div className="sgm-pills" data-small><i /><i /><i data-end /></div>
        </div>
      </div>
      <span className="sgm-dots">{SCREENS.map((s, i) => <i key={s} data-on={i === at || undefined} />)}</span>
    </Item>
  )
}
/** Yaka kartı: ipi masada sürünür. "Fotoğraf" seçilince bütün yüzeylerde değişir */
export function BadgeThing({ onPhoto }) {
  const { me, go } = useDesk()
  return (
    <>
      <Strap identity={me} />
      <Item id="yaka" light="yaka" label="Yaka kartı" what="ofiste taktığın kimlik" z={18} gloss paper className="sgm-badge" open={{ label: "Kimliğim", run: () => go(`ekip/${me.id}`) }} more={{ label: "Fotoğraf", run: onPhoto }} onTap={() => go(`ekip/${me.id}`)}>
        <i className="sgm-clip" /><div className="sgm-pvc"><LiveSurface identity={me} surface="badge" /></div>
      </Item>
    </>
  )
}
/** İsimlik: kazınmış ad. Burada yazılan her yerde değişir */
export function Plate({ bind }) {
  const { me } = useDesk(), en = me.lang === "en", rows = [["name", me.name, "Ad"], en ? ["roleEn", me.roleEn, "İngilizce unvan"] : ["role", me.role, "Unvan"]]
  return (
    <Item id="isimlik" light="ad" label="İsimlik" what="adını yaz, her yerde değişir" z={34} ax={0} paper className="sgm-plate">
      {rows.map(([k, v, l]) => <label key={k} data-k={k} style={k === "name" && v.length > 17 ? { fontSize: `${((3.5 * 17) / v.length).toFixed(2)}em` } : undefined}><span aria-hidden="true">{v || l}</span><input {...bind(k)} value={v} placeholder={l} aria-label={l} spellCheck={false} autoComplete="off" maxLength={k === "name" ? 34 : 48} /></label>)}
    </Item>
  )
}
