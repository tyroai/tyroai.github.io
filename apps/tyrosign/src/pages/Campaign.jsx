// Kampanya: imzaların altında hangi afiş, ne zamana kadar; kaç tık getirdi, sırada ne var. Adres: #/kampanya?gorunum=afisler · #/kampanya?aralik=ay · #/kampanya/<kimlik>
import { useCallback } from "react"
import Add01Icon from "@hugeicons/core-free-icons/Add01Icon"
import { company } from "@tyro/world"
import { Button, day, num, toast, usePhone } from "@tyro/ui"
import { Card, Export, None, Page } from "@tyro/ui/look.jsx"
import { addCampaign, audience, campaign, campaigns, campaignTotals, makeHolidayCampaign, nextHoliday, PHASE, releaseBanners, useSign } from "../state/index.js"
import { Tip, useLook } from "../look/parts.jsx"
import { CampaignLens } from "./Campaign.lens.jsx"
import { again, patch, toWhom } from "./Campaign.model.js"
import { Plan } from "./Campaign.plan.jsx"
import { Posters } from "./Campaign.posters.jsx"
import { Results } from "./Campaign.results.jsx"
import { setRoute } from "./Team.jsx"
import "./Campaign.css"

const LOOKS = [{ id: "takvim", label: "Takvim" }, { id: "afisler", label: "Afişler" }, { id: "sonuclar", label: "Sonuçlar" }], VIEW = { takvim: Plan, afisler: Posters, sonuclar: Results }

export default function Campaign({ parts, query, go }) {
  useSign()
  const phone = usePhone(), [look, setLook] = useLook("kampanya", LOOKS), id = campaign(parts[1]) ? parts[1] : null, list = campaigns(), feast = nextHoliday(), many = (k) => list.filter((c) => c.phase === k).length, View = VIEW[look]
  const open = useCallback((k) => setRoute(go, `kampanya/${k}`), [go]), close = useCallback(() => setRoute(go, "kampanya"), [go])
  const born = (r, text) => { toast(text, { undo: () => { r.undo(); close() } }); open(r.id) }
  const add = (c) => born(addCampaign(c), "Afiş taslağı açıldı"), reuse = (c) => born(again(c), "Kopyası taslak olarak açıldı")
  const holiday = () => { const r = makeHolidayCampaign(); if (r?.undo) born(r, `${feast.name} afişi hazır`); else if (r) open(r.id) }
  const move = (k, p) => toast(`${campaign(k).title}: ${day(p.start)} – ${day(p.end)}`, { undo: patch(k, p, "Tarih değişti") })
  const free = (people) => toast(`${people.length} imza yeni afişe geçti`, { undo: releaseBanners(people) })
  return (
    <>
      <Page name="Kampanya" sub={`${num(many("live"))} afiş yayında, ${num(many("planned"))} afiş sırada`} className={`sgc is-${look}`} looks={LOOKS} look={look} onLook={setLook} flow={look === "afisler" || phone}
        acts={<>
          <Export file="tyro Sign afişler" sheet="Afişler" rows={list} columns={[{ key: "title", title: "Afiş", width: 34 }, { key: "durum", title: "Durum", width: 12, get: (c) => PHASE[c.phase] }, { key: "start", title: "Başlangıç", width: 14 }, { key: "end", title: "Bitiş", width: 14 }, { key: "kime", title: "Kime", width: 30, get: (c) => toWhom(c, (x) => company(x).short) }, { key: "kisi", title: "Kişi", get: (c) => audience(c.id).length }, { key: "ileti", title: "Giden ileti", get: (c) => campaignTotals(c.id).sent }, { key: "tik", title: "Tık", get: (c) => campaignTotals(c.id).clicks }]} />
          <Button kind="ink" icon={Add01Icon} onClick={() => add()}>Yeni afiş</Button>
        </>}
        hint={<Tip page="kampanya" />}>
        {!list.length ? <Card><None>Henüz afiş yok</None></Card> : <View {...{ list, phone, id, open, add, reuse, holiday, move, free, feast, range: query.aralik }} />}
      </Page>
      <CampaignLens id={id} onClose={close} onOpen={open} onReuse={reuse} onFree={free} />
    </>
  )
}
