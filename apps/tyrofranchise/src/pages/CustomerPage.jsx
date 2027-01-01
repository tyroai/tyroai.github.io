// Müşterinin sayfası: neyi var, ne zaman yenilenecek, ne ödedi, kim aranacak.
import { useMemo } from "react"
import CallIcon from "@hugeicons/core-free-icons/CallIcon"
import Mail01Icon from "@hugeicons/core-free-icons/Mail01Icon"
import { Button, dayLong, go, money, moneyFull, num, toast } from "@tyro/ui"
import { cardFor, customer, dealer, DEVICE, extend, flow, PACKAGES, payments, payRow, remind, renew, subscriptions, TODAY, useSel } from "@/state/index.js"
import { Avatar, Card, Dealer, Export, Key, None, Prod, State, Table } from "@/look/parts.jsx"
import { Bar as Fill, Columns } from "@/look/charts.jsx"
import { Tile } from "@/look/marks.jsx"
import { Detail, useTab } from "@/look/Detail.jsx"
import { CState, dueText, PAY_EXPORT, payColumns } from "@/look/tables.jsx"
import { monthCard } from "./Overview.jsx"
import "./Customers.css"

const copy = (text, what) => navigator.clipboard?.writeText(text).then(() => toast(`${what} kopyalandı`), () => toast(text))
const TONE = { gecikti: "kotu", yakin: "uyari", aktif: "iyi", kayip: "" }, SAY = { gecikti: "Gecikti", yakin: "Yaklaşıyor", aktif: "Aktif", kayip: "Bitti" }
/** Abonelik satırı: dönemin ne kadarı geçti, ne kadarı kaldı */
export function SubRow({ s, acts }) {
  const span = s.plan === "Yıllık" ? 365 : 30, past = Math.min(1, Math.max(0, 1 - s.due / span))
  return <li data-bitti={!s.live || undefined}><Tile i={s.pkgNo} s={34} /><span><b>{s.pkgName}</b><small>{s.plan}, {num(s.terms)}. dönem</small></span>{acts ?? <span><b>{moneyFull(s.price)}</b><small>{s.live ? dueText(s.due) : "bitti"}</small></span>}{s.live && <Fill v={past} tone={s.due < 0 ? "var(--fv-neg)" : s.due <= 14 ? "var(--fv-warn)" : undefined} />}</li>
}
/** Kimlik ve iletişim */
export function InfoCard({ id }) {
  const k = cardFor(id), rows = [["Yetkili", `${k.person}, ${k.role}`], ["Telefon", k.phone], ["E-posta", k.mail], ["Firma türü", k.kind], ["Vergi no", k.tax], ["Vergi dairesi", k.office], ["Adres", k.address]]
  return <dl className="fr-dl mu-bilgi">{rows.map(([a, b]) => [<dt key={a}>{a}</dt>, <dd key={`${a}v`} data-tip={String(b).length > 26 ? b : undefined}>{b}</dd>])}</dl>
}
/** Cihazın küçük çizimi */
const Device = ({ m }) => m ? <svg className="cihaz" viewBox="0 0 64 64" aria-hidden="true"><rect x="8" y="14" width="48" height="31" rx="4" fill="var(--fr-wall-2)" stroke="var(--fr-line)" /><rect x="12" y="18" width="40" height="23" rx="2" fill="var(--fr-glass)" /><path d="M24 45h16l4 9H20Z" fill="var(--fr-door)" /><rect x="16" y="22" width="14" height="4" rx="2" fill="var(--fv-cast)" /></svg> : <svg className="cihaz" viewBox="0 0 64 64" aria-hidden="true"><rect x="19" y="5" width="26" height="54" rx="5" fill="var(--fr-wall-2)" stroke="var(--fr-line)" /><rect x="23" y="10" width="18" height="17" rx="2" fill="var(--fr-glass)" /><rect x="25" y="13" width="9" height="3.500" rx="1.750" fill="var(--fv-cast)" />{[0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => <rect key={`${r}${c}`} x={23.500 + c * 6.200} y={32 + r * 7} width="4.600" height="4.600" rx="1.200" fill="var(--fr-door)" opacity={r === 2 && c === 2 ? 1 : 0.35} />))}</svg>

export function CustomerPage({ id }) {
  const c = useSel(customer, id), subs = useSel(subscriptions, id), pays = useSel(payments, useMemo(() => ({ cust: id }), [id])), rows = useMemo(() => pays.map(payRow), [pays]), fl = useSel(flow, useMemo(() => ({ cust: id }), [id])), d = useSel(dealer, c?.dealer), dev = subs.filter((s) => s.term)
  const tabs = [{ id: "ozet", label: "Özet" }, { id: "odemeler", label: "Ödemeler", n: num(rows.length) }, { id: "cihazlar", label: "Cihazlar", n: num(dev.length) }], tab = useTab(tabs)
  if (!c) return null
  const k = cardFor(id), live = subs.filter((s) => s.live), due = live.filter((s) => s.due <= 30), months = Math.round(-c.since / 30.4), miss = PACKAGES.filter((p) => !c.pkgs.includes(p.i))
  return (
    <Detail home="musteriler" tabs={tabs} tab={tab} mark={<Avatar name={c.name} s={64} big={c.big} />} name={c.name} tags={<CState s={c.state} />} sub={<>{c.type}<i className="by-nokta" />{c.city}<i className="by-nokta" />Bayisi {c.dealerName}</>}
      acts={<><Button icon={CallIcon} tip={k.phone} aria-label="Telefonu kopyala" onClick={() => copy(k.phone, "Telefon")} /><Button icon={Mail01Icon} tip={k.mail} aria-label="E-postayı kopyala" onClick={() => copy(k.mail, "E-posta")} />{due.length > 0 && <Button kind="ink" onClick={() => toast(`${c.name}: ${due.length} abonelik yenilendi`, { undo: renew(due.map((s) => s.id)) })}>{due.length > 1 ? `${due.length} aboneliği yenile` : "Aboneliği yenile"}</Button>}</>}
      kpis={[{ name: "Yıllık değer", v: money(c.arr), note: `${num(c.live)} abonelik` }, { name: "12 ayda ödenen", v: money(c.paid12), note: `toplam ${num(rows.filter((r) => r.state !== "iade").length)} ödeme` }, { name: "Sıradaki vade", v: c.due == null ? "–" : dueText(c.due), note: live[0] && c.due != null ? dayLong(live[0].dueDate) : null }, { name: "Riskteki tutar", v: money(c.risk), note: "30 gün içinde" }, { name: "Müşterimiz", v: months >= 12 ? `${Math.floor(months / 12)} yıl` : `${Math.max(1, months)} ay`, note: dayLong(new Date(+TODAY + c.since * 864e5)) }]}>
      {tab === "ozet" ? (
        <div className="fr-iki" style={{ "--yan": "22rem" }}>
          <div className="fr-yig" style={{ "--r": "minmax(12rem, 1fr) minmax(11rem, .8fr)" }}>
            <Card name="Abonelikler" light="m-abo" side={<span className="ty-3 ty-s">{num(live.length)} açık, {num(subs.length - live.length)} bitmiş</span>}><div className="fr-govde" style={{ padding: 0 }}><ul className="mu-abo mu-genis">{subs.map((s) => <SubRow key={s.id} s={s} acts={<span className="mu-isler"><State t={TONE[s.state]}>{SAY[s.state]}</State><b>{moneyFull(s.price)}</b><small>{s.live ? dueText(s.due) : "–"}</small>{s.live && s.due <= 30 && <><Button size="sm" onClick={() => toast(`${s.pkgName}: 7 gün süre`, { undo: extend(s.id) })}>Süre ver</Button><Button size="sm" kind="ink" onClick={() => toast(`${s.pkgName} yenilendi`, { undo: renew(s.id) })}>Yenile</Button></>}</span>} />)}</ul></div></Card>
            <Card name="Ödemeler, iki yıl" side={<Key items={[["Yenileme", "kutu", "var(--fr-renew)"], ["İlk satış", "kutu", "var(--fr-first)"]]} />}><Columns months={fl.slice(1).map((x) => ({ m: x.m, parts: [x.renew, x.first] }))} tones={["var(--fr-renew)", "var(--fr-first)"]} card={monthCard()} label="Aylık ödemeler" /></Card>
          </div>
          <div className="fr-yig" style={{ "--r": "auto minmax(0, 1fr)" }}>
            <Card name="İletişim ve kimlik"><InfoCard id={id} />{d && <div className="mu-bayi"><Dealer d={d} sub="Hizmet aldığı bayi" /></div>}</Card>
            {miss.length > 0 && <Card name="Henüz kullanmadığı ürünler"><div className="fr-govde">{miss.map((p) => <div key={p.id} className="mu-eksik"><Prod i={p.i} s={34} onClick={() => go(`urunler/${p.id}`)} /><small>₺{num(p.price)} / ay</small></div>)}</div></Card>}
          </div>
        </div>
      ) : tab === "odemeler" ? <Card name={`${num(rows.length)} ödeme`} side={<Export file={`${c.name} ödemeler`} rows={rows} columns={PAY_EXPORT} />}><Table dense label="Ödemeler" min={46} rows={rows} id={(r) => r.no} columns={payColumns({ cust: false })} /></Card>
        : dev.length ? <div className="mu-cihaz">{dev.map((s) => <div key={s.id}><Device m={s.m} /><h4>{s.model}</h4><State t={DEVICE[s.dev].tone}>{DEVICE[s.dev].label}</State><dl className="fr-dl"><dt>Seri no</dt><dd className="mu-seri">{s.serial}</dd><dt>Bağlantı</dt><dd>{s.link}</dd><dt>Kurulum</dt><dd>{dayLong(s.startDate)}</dd><dt>Ürün</dt><dd>{s.pkgName}</dd><dt>Son veri</dt><dd>{!s.live ? "–" : s.silent ? `${s.silent} gün önce` : "bugün"}</dd></dl></div>)}</div> : <Card><None>Bu müşteride cihaz yok</None></Card>}
    </Detail>
  )
}
