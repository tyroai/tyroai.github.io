// Afişler: büyük önizleme, ne zaman, kimlerin imzasında, kaç tık. Yayındakiler üstte.
import { company } from "@tyro/world"
import { day, num, useTheme } from "@tyro/ui"
import { Section } from "@tyro/ui/look.jsx"
import { Banner } from "../cards/index.jsx"
import { audience, campaignTotals, carriers } from "../state/index.js"
import { Phase } from "../look/parts.jsx"
import { toWhom } from "./Campaign.model.js"

const GROUPS = [[["live"], "Yayında", "Bugün imzaların altında"], [["planned", "draft"], "Sırada", "Günü gelince kendiliğinden çıkar"], [["ended"], "Bitti", "En yenisi başta"]]
export function Posters({ list, open, id }) {
  const [theme] = useTheme()
  return GROUPS.map(([ks, name, note]) => { const l = list.filter((c) => ks.includes(c.phase)); if (ks[0] === "ended") l.reverse(); return l.length > 0 && (
    <Section key={name} name={name} note={note}>
      <div className="fv-izg sgc-afisler" style={{ "--n": 3 }}>{l.map((c) => { const t = campaignTotals(c.id), on = carriers(c.id).length, who = toWhom(c, (x) => company(x).short); return (
        <button key={c.id} type="button" className="fv-kart sgc-afis" data-light={`afis-${c.id}`} data-on={id === c.id || undefined} data-faz={c.phase} onClick={() => open(c.id)}>
          <span className="sgc-on" data-olcek=""><Banner campaign={c} dark={theme === "dark"} /></span>
          <span className="sgc-kunye"><b>{c.title}</b>{c.phase === "draft" && <Phase of={c} />}</span>
          <span className="sgc-bilgi"><span>{day(c.start)} – {day(c.end)}</span><span data-tip={who}>{c.phase === "live" || (c.phase === "ended" && on) ? `${on} imzada` : `${audience(c.id).length} kişiye`}</span>{t.sent > 0 && <b>{num(t.clicks)} tık</b>}</span>
        </button>) })}</div>
    </Section>) })
}
