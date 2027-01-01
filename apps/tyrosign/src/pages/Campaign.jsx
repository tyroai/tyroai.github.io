// Kampanya: hangi afiş, ne zaman, ne işe yaradı. Küre bugün: sağı asılı afişler, solu sonuçları. Adres: #/kampanya?aralik=ay · #/kampanya/<kimlik>
import { useCallback, useMemo } from "react"
import Add01Icon from "@hugeicons/core-free-icons/Add01Icon"
import MoonsetIcon from "@hugeicons/core-free-icons/MoonsetIcon"
import { Button, day, Delta, Dock, Empty, Hero, num, Num, Segmented, Stage, toast, usePhone, Why } from "@tyro/ui"
import { pal } from "../brand/index.js"
import { addCampaign, campaign, campaigns, makeHolidayCampaign, nextHoliday, releaseBanners, useSign } from "../state/index.js"
import { CampaignLens } from "./Campaign.lens.jsx"
import { month30, patch, RANGES } from "./Campaign.model.js"
import { Wall } from "./Campaign.wall.jsx"
import "./Campaign.css"

export default function Campaign({ parts, query, go }) {
  const s = useSign(), phone = usePhone(), wide = RANGES.find((r) => r.id === query.aralik) ?? RANGES[1], range = phone ? { ...wide, a: wide.phone ?? wide.a } : wide, id = campaign(parts[1]) ? parts[1] : null
  const sum = useMemo(() => month30(), [s]), feast = nextHoliday(), live = campaigns().filter((c) => c.phase === "live").length
  const open = useCallback((k) => go(`kampanya/${k}`, query), [query.aralik]) // eslint-disable-line
  const close = useCallback(() => go("kampanya", query), [query.aralik]) // eslint-disable-line
  const move = (k, p) => toast(`${day(p.start)} – ${day(p.end)}`, { undo: patch(k, p, "Tarih değişti") })
  const add = (c) => { const r = addCampaign(c); toast("Afiş taslağı açıldı", { undo: () => { r.undo(); close() } }); open(r.id) }
  const holiday = () => { const r = makeHolidayCampaign(); if (!r) return; if (r.undo) toast(`${feast.name} afişi hazır`, { undo: () => { r.undo(); close() } }); open(r.id) }
  const cut = (l) => toast(`${l.people.length} imza yeni afişe geçti`, { undo: releaseBanners(l.people) })
  return (
    <>
      <Stage className="sgc sg-wall" data-narrow={(!!id && !phone) || undefined} height="calc(100dvh - 4.4rem)">
        <Wall stamp={s} range={range} phone={phone} pickedId={id} narrow={!!id && !phone} onPick={open} onMove={move} onDraw={add} onCut={cut} onHoliday={holiday} feast={feast} top={164} bottom={72} />
        <Hero sub={<>{sum.was > 0 && <span data-tip="Önceki 30 güne göre"><Delta v={sum.v / sum.was - 1} /></span>}<span>{live} yayında</span></>}>
          <Why source={`Son 30 gün, imzadaki afişe basılan${sum.was ? `. Önceki 30 günde ${num(sum.was)}` : ""}`} rows={[...sum.rows.map(({ c, v }) => ({ label: c.title, v, text: num(v), op: "+", tone: pal(c.palette).accent })), { label: "Tıklama", v: sum.v, text: num(sum.v), total: true }]}><Num className="ty-big" v={sum.v} unit="tık, 30 günde" /></Why>
        </Hero>
        {!campaigns().length && <div className="sgc-none"><Empty>Afiş yok</Empty></div>}
        <Dock label="Kampanya">
          <Segmented options={RANGES} value={range.id} onChange={(v) => go(id ? `kampanya/${id}` : "kampanya", { aralik: v === "ceyrek" ? null : v })} label="Aralık" />
          <hr />
          {feast && !feast.campaign && <span data-light="bayram"><Button kind="ghost" size="sm" icon={MoonsetIcon} tip={`${feast.name}, ${feast.days} gün sonra`} onClick={holiday}>{phone ? null : "Bayram"}</Button></span>}
          <Button kind="ink" size="sm" icon={Add01Icon} onClick={() => add()}>Yeni afiş</Button>
        </Dock>
      </Stage>
      <CampaignLens id={id} onClose={close} onOpen={open} />
    </>
  )
}
