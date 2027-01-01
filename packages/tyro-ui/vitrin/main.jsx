import { useMemo, useState } from "react"
import "@tyro/ui/index.css"
import Home01Icon from "@hugeicons/core-free-icons/Home01Icon"
import ChartLineData01Icon from "@hugeicons/core-free-icons/ChartLineData01Icon"
import Layers01Icon from "@hugeicons/core-free-icons/Layers01Icon"
import SlidersHorizontalIcon from "@hugeicons/core-free-icons/SlidersHorizontalIcon"
import Database01Icon from "@hugeicons/core-free-icons/Database01Icon"
import Download04Icon from "@hugeicons/core-free-icons/Download04Icon"
import ArrowTurnBackwardIcon from "@hugeicons/core-free-icons/ArrowTurnBackwardIcon"
import { Bars, Button, Chip, Delta, Dock, Empty, Face, Faces, Field, Hero, Icon, Input, Ledger, Legend, Lens, Menu, Meter, Num, Orb, Ring, Segmented, Select, Shelf, Shell, Slider, Spark, Stack, Stage, Switch, Tag, Thing, Why, mount, rng, toast, useRoute } from "@tyro/ui"

const APPS = ["forecast", "sign", "project", "franchise", "trade", "stock"]
const ME = { name: "Ömer Gümüş", role: "Satış Yöneticisi" }
const NAV = [
  { id: "ufuk", label: "Ufuk", icon: Home01Icon, bar: true }, { id: "urun", label: "Ürünler", icon: Layers01Icon, bar: true, count: 30 },
  { id: "senaryo", label: "Senaryolar", icon: SlidersHorizontalIcon, bar: true, count: 2, lit: true, group: "Plan" }, { id: "isabet", label: "İsabet", icon: ChartLineData01Icon, bar: true, group: "Plan" }, { id: "veri", label: "Veriler", icon: Database01Icon, group: "Plan" },
]
const NAMES = ["Zeynep Acar", "Kaan Özdemir", "Derya Çelik", "Onur Polat", "Gizem Tunç", "Tuna Erdoğan", "Melis Sarıçam", "Barış Taşkın"]
const TONES = [["good", "Yolunda"], ["warn", "Yaklaşıyor"], ["bad", "Gecikti"], ["off", "Kapalı"]]

function App() {
  const { page, go } = useRoute("ufuk")
  const [app, setApp] = useState(new URLSearchParams(location.search).get("app") ?? "forecast")
  const [seg, setSeg] = useState("Ay"), [v, setV] = useState(62), [on, setOn] = useState(true), [pick, setPick] = useState(null), [q, setQ] = useState(""), [sel, setSel] = useState(null), [m, setM] = useState(3)
  const rows = useMemo(() => { const r = rng("vitrin"); return Array.from({ length: 60 }, (_, i) => ({ id: i, name: r.pick(["İç Cephe Boyası", "Tavan Boyası", "Antipas Astar", "Epoksi Zemin", "Derz Dolgusu"]) + " " + (i + 1), who: r.pick(NAMES), v: r.between(2e5, 9e6), d: r.between(-0.2, 0.3), t: r.pick(TONES), s: Array.from({ length: 12 }, () => r.between(2, 9)) })) }, [])
  const cur = rows.find((r) => r.id === pick)
  const cols = [
    { key: "name", title: "Ürün", render: (r) => <b className="ty-b">{r.name}</b> }, { key: "who", title: "Sorumlu", render: (r) => <span className="ty-row"><Face name={r.who} size={22} />{r.who}</span> },
    { key: "s", title: "12 ay", sort: false, width: "9rem", render: (r) => <Spark data={r.s} height={26} fill={false} /> }, { key: "t", title: "Durum", get: (r) => r.t[1], render: (r) => <Tag tone={r.t[0]}>{r.t[1]}</Tag> },
    { key: "d", title: "Fark", right: true, render: (r) => <Delta v={r.d} /> }, { key: "v", title: "Tutar", right: true, render: (r) => <Num v={r.v} kind="money" /> },
  ]
  return (
    <Shell app={app} me={ME} nav={NAV} page={page} onGo={go} ask={{ chips: ["Nisan neden yüksek?", "En riskli ürün"], items: rows.slice(0, 30).map((r) => ({ id: r.id, group: "Ürünler", label: r.name, hint: r.who, run: () => setPick(r.id) })), answer: (s) => (s.includes("isan") ? { visual: <Bars height={110} data={[3, 5, 8, 6, 4].map((x, i) => ({ label: ["Şub", "Mar", "Nis", "May", "Haz"][i], v: x, on: i === 2 }))} />, text: "Nisan, Ramazan bittiği için iki hafta öne geldi.", light: [{ at: "sutun", text: "Zirve burada." }] } : null) }}
      tyro={[{ id: "a", at: "sutun", text: "Nisan zirvesi iki hafta öne kaydı.", action: { label: "Planı kaydır", run: () => {}, done: "Plan kaydırıldı", undo: () => {} } }, { id: "b", at: "hedef", text: "Hedefe 4,2 milyon kaldı." }, { id: "c", at: "raf", text: "Bu iki üründe stok önce bitecek." }]} tour={[{ at: "menu-ufuk", text: "Buradan gez." }]}
      actions={<><Menu align="end" items={APPS.map((a) => ({ id: a, label: a, on: a === app, run: () => { setApp(a) } }))}><Button kind="ghost">{app}</Button></Menu><Button kind="ghost" icon={Download04Icon} tip="Excel" onClick={() => toast("Excel hazır", { undo: () => {} })} /></>}>
      {page === "ufuk" ? (
        <>
          <Stage height="26rem">
            <Hero sub={<><Delta v={0.124} /><span>12 aylık tahmin</span></>}><Why rows={[{ label: "Geçen yıl", v: 40, text: "₺431 Mn" }, { op: "+", label: "Büyüme", v: 5, text: "₺38 Mn" }, { op: "+", label: "Ramazan", v: 1.6, text: "₺17 Mn" }, { label: "Tahmin", text: "₺486 Mn", total: true }]} source="Satış geçmişi, 36 ay"><Num className="ty-big" v={486123000} kind="money" /></Why></Hero>
            <div style={{ position: "absolute", left: 30, right: 30, bottom: 76 }} data-light="sutun"><Bars height={190} data={[3, 4, 5, 8, 6, 4, 3, 5, 6, 7, 5, 4].map((x, i) => ({ label: ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"][i], v: x, on: i === m, ahead: i > 5 }))} format={(x) => `₺${x} Mn`} onPick={setM} /></div>
            <Dock><Segmented options={["Ay", "Hafta", "Gün"]} value={seg} onChange={setSeg} label="Aralık" /><hr /><Select options={NAMES} value={sel} onChange={setSel} all="Herkes" label="Sorumlu" size="sm" /><Button kind="ghost" size="sm" icon={ArrowTurnBackwardIcon} tip="Geri al" /></Dock>
          </Stage>
          <div className="ty-page">
            <div className="ty-row" data-wrap style={{ gap: "1.5rem", marginBottom: "1.25rem" }}>
              <Button kind="ink">Kaydet</Button><Button>Vazgeç</Button><Button kind="ghost">Dışa aktar</Button><Button kind="light">Uygula</Button><Switch on={on} onChange={setOn} label="Kampanya" /><div style={{ width: "14rem" }}><Slider value={v} onChange={setV} mark={50} label="Fiyat" /></div><span className="ty-tab">{v}</span><Chip on={on} onClick={() => setOn(!on)}>Ramazan</Chip><Chip>Deprem yok</Chip><Faces people={NAMES.map((name) => ({ name }))} />
            </div>
            <div className="ty-row" style={{ gap: "2.5rem", marginBottom: "1.5rem", flexWrap: "wrap" }}>
              <Ring v={0.72} label="Hedef"><b data-light="hedef">%72</b></Ring><div style={{ width: "18rem", display: "grid", gap: "0.75rem" }}><Meter v={0.6} /><Meter v={0.86} tone="var(--ty-light)" /><Stack parts={[{ label: "Boya", v: 4, color: "var(--ty-c1)" }, { label: "Yapı", v: 3, color: "var(--ty-c2)" }, { label: "Yalıtım", v: 2, color: "var(--ty-c3)" }, { label: "Zemin", v: 1.4, color: "var(--ty-c4)" }, { label: "Katkı", v: 1, color: "var(--ty-c5)" }]} /><Legend items={[{ label: "Boya", color: "var(--ty-c1)" }, { label: "Yapı", color: "var(--ty-c2)" }, { label: "Tahmin", color: "var(--ty-light)", line: "dash" }]} /></div>
              <div style={{ width: "16rem" }}><Spark data={[3, 4, 3.6, 5, 6, 5.4]} ahead={[6.2, 7, 7.4]} height={64} /></div><Field label="Ürün adı"><Input placeholder="Yaz" /></Field><Orb size={72} shadow /><Orb size={56} mood="think" shadow /><Orb size={56} mood="happy" shadow />
            </div>
            <div data-light="raf"><Shelf label="Ürünler">{rows.slice(0, 14).map((r) => <Thing as="button" key={r.id} aria-pressed={pick === r.id} onClick={() => setPick(r.id)} style={{ width: "11.5rem", padding: "0.875rem 1rem" }}><div className="ty-b ty-cut">{r.name}</div><Spark data={r.s.slice(0, 8)} ahead={r.s.slice(8)} height={48} /><div className="ty-row" style={{ justifyContent: "space-between" }}><Num v={r.v} kind="money" /><Delta v={r.d} /></div></Thing>)}</Shelf></div>
            <div className="ty-row" style={{ margin: "1.25rem 0 0.5rem" }}><b className="ty-h">Ürünler</b><span className="ty-gap" /><input className="ty-input" style={{ width: "14rem" }} placeholder="Ara" value={q} onChange={(e) => setQ(e.target.value)} /></div>
            <Ledger columns={cols} rows={rows} picked={pick} onPick={(r) => setPick(r.id)} find={q} />
          </div>
        </>
      ) : <Empty action={<Button icon={Layers01Icon} onClick={() => go("ufuk")}>Ufka dön</Button>}>Burada henüz bir şey yok</Empty>}
      <Lens open={!!cur} id={pick} onClose={() => setPick(null)} title={cur?.name} sub={cur?.who} mark={cur && <Face name={cur.who} size={34} />} foot={<><Button kind="ink">Onayla</Button><Button kind="ghost">Devret</Button></>}>
        {cur && <><Spark data={cur.s.slice(0, 9)} ahead={cur.s.slice(8)} height={110} /><div className="ty-row" style={{ justifyContent: "space-between" }}><Num className="ty-mid" v={cur.v} kind="money" /><Delta v={cur.d} /></div><Bars height={110} data={cur.s.map((x, i) => ({ label: i + 1, v: x, on: i === 8 }))} /><div style={{ display: "grid", gap: "0.625rem" }}>{NAMES.slice(0, 5).map((n, i) => <div key={n} className="ty-row"><Face name={n} size={24} /><span className="ty-cut" style={{ flex: 1 }}>{n}</span><span style={{ width: "6rem" }}><Meter v={0.9 - i * 0.15} /></span></div>)}</div></>}
      </Lens>
    </Shell>
  )
}
mount(new URLSearchParams(location.search).get("app") ?? "forecast", <App />)
