// Tahsilat: her ödeme bir kum tanesi. Üstte kumul (src/tide/Dune.jsx), altta aynı taneler defter olarak (src/tide/Roll.jsx); biri kayınca öteki izler.
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import Download04Icon from "@hugeicons/core-free-icons/Download04Icon"
import FilterHorizontalIcon from "@hugeicons/core-free-icons/FilterHorizontalIcon"
import LayoutThreeColumnIcon from "@hugeicons/core-free-icons/LayoutThreeColumnIcon"
import { Button, day, Dock, Find, Hero, Menu, money, moneyFull, monthYear, Num, num, Select, Stage, Tag, useKeys, usePhone, useSize, Why } from "@tyro/ui"
import { allDealers, monthDate, monthFrom, NOW, PACKAGES, payments, payRow, paySum, PAY_STATES, setQuery, useSel, view as eye } from "@/state/index.js"
import { paymentsFile } from "@/export/payments.js"
import { PrintSlip } from "@/export/Print.jsx"
import { useNarrow } from "@/shop/narrow.js"
import { Dune } from "@/tide/Dune.jsx"
import { Roll } from "@/tide/Roll.jsx"
import { Slip } from "@/tide/Slip.jsx"
import "./Payments.css"

const COLS = [
  { key: "date", title: "Tarih", render: (r) => <time>{day(r.date)} {String(r.date.getFullYear()).slice(2)}</time>, width: "6.5rem", get: (r) => r.no + r.day * 1e5 }, { key: "code", title: "Belge", width: "7rem" },
  { key: "biz", title: "İşletme", render: (r) => <b>{r.biz}</b> }, { key: "dealerName", title: "Bayi", width: "8.5rem" }, { key: "pkgName", title: "Paket", width: "6.5rem" }, { key: "plan", title: "Dönem", width: "5.5rem" }, { key: "kind", title: "Tür", width: "6.5rem" }, { key: "way", title: "Yol", width: "5.5rem" },
  { key: "state", title: "Durum", render: (r) => <Tag tone={PAY_STATES[r.state].tone}>{PAY_STATES[r.state].label}</Tag>, width: "7.5rem" }, { key: "net", title: "Net", right: true, render: (r) => moneyFull(r.net), width: "7rem" }, { key: "vat", title: "KDV", right: true, render: (r) => moneyFull(r.vat), width: "6rem" },
  { key: "gross", title: "Tutar", right: true, render: (r) => <b className={r.state === "iade" ? "gg-gone" : undefined}>{moneyFull(r.gross)}</b>, width: "7.5rem" },
], START = ["date", "biz", "dealerName", "pkgName", "kind", "state", "gross"], SMALL = ["date", "biz", "gross"], KINDS = ["İlk satış", "Yenileme"], KEEP = "fr-tahsilat-sutun"
const saved = () => { try { const x = JSON.parse(localStorage.getItem(KEEP)); return Array.isArray(x) && x.length ? x : START } catch { return START } }

export function Payments({ query }) {
  const own = eye.use((v) => v.dealer) != null // bayi gözünde tek bayi var: Bayi sütunu ve süzgeci yok
  const phone = usePhone(), narrow = useNarrow(), [box, { w }] = useSize(), dune = useRef(null), roll = useRef(null), [no, setNo] = useState(null), [print, setPrint] = useState(false), [cols, setCols] = useState(saved), [sort, setSort] = useState(["date", -1]), [q, setQ] = useState(query.q ?? "")
  const f = useMemo(() => { const x = { q: query.q || undefined, month: query.ay || undefined, pkg: query.paket || undefined, dealer: (!own && query.kim) || undefined, state: query.durum || undefined, kind: query.tur || undefined }; return Object.fromEntries(Object.entries(x).filter(([, v]) => v)) }, [query.q, query.ay, query.paket, query.kim, query.durum, query.tur, own])
  const found = useSel(payments, f), sum = useSel(paySum, f), back = f.state === "iade", all = !Object.keys(f).length, dealers = useSel(allDealers)
  useEffect(() => { if ((query.q ?? "") === q) return undefined; const id = setTimeout(() => setQuery({ q: q || null }, { replace: true }), 180); return () => clearTimeout(id) }, [q]) // eslint-disable-line
  useEffect(() => { setQ(query.q ?? "") }, [query.q])
  const rows = useMemo(() => { const [k, dir] = sort; if (k === "date") return dir < 0 ? found : [...found].reverse(); const c = COLS.find((x) => x.key === k), get = c.get ?? ((r) => r[k]); return [...found].sort((a, b) => { const x = get(payRow(a)), y = get(payRow(b)); return (typeof x === "string" ? x.localeCompare(y, "tr") : x - y) * dir }) }, [found, sort])
  const shown = useMemo(() => COLS.filter((c) => (phone ? SMALL : cols).includes(c.key) && !(own && c.key === "dealerName")).map((c) => (phone && c.key === "date" ? { ...c, width: "4.75rem", render: (r) => <time>{day(r.date)}</time> } : phone && c.key === "gross" ? { ...c, width: "5.5rem" } : c)), [cols, phone, own])
  // Tutar her zaman görünür: mercek yanda açılınca ya da tablette en az aranan sütunlar sırayla çekilir (sütunları kendi seçen tablette yana kaydırır)
  const beside = no != null && !narrow, crowded = beside || (narrow && !phone && cols.join() === START.join())
  const tight = useMemo(() => { if (!crowded || !w) return shown; const room = (w - 60 - (beside ? 408 : 0)) / 16; let xs = shown; for (const k of ["way", "plan", "vat", "code", "kind", "net", "pkgName", "state", "dealerName"]) { if (xs.reduce((s, c) => s + (parseFloat(c.width) || 12), 0) <= room) break; xs = xs.filter((c) => c.key !== k) } return xs }, [shown, crowded, beside, w])
  const toggle = (k) => setCols((xs) => { const next = xs.includes(k) ? (xs.length > 2 ? xs.filter((x) => x !== k) : xs) : [...xs, k]; try { localStorage.setItem(KEEP, JSON.stringify(next)) } catch { /* saklanamazsa bu oturumda kalır */ } return next })
  const view = useCallback((list) => dune.current?.see(list, sort[0] === "date" && list.length ? payRow(list[0]).day : 0), [sort])
  const toDay = useCallback((d) => { const s = sort[1]; let a = 0, b = rows.length; while (a < b) { const m = (a + b) >> 1; (s < 0 ? payRow(rows[m]).day > d : payRow(rows[m]).day < d) ? (a = m + 1) : (b = m) } roll.current?.to(a) }, [rows, sort])
  const grab = (d) => { if (sort[0] !== "date") setSort(["date", -1]); else toDay(d) }
  const clear = () => { setQ(""); setQuery({ q: null, ay: null, paket: null, kim: null, durum: null, tur: null }) }
  useKeys({ escape: () => { if (all || no != null) return false; clear() } }, !all && no == null)
  const m = query.ay ? monthFrom(query.ay) : null, opt = (items, none) => [{ id: "", label: none }, ...items]
  const filters = { paket: opt(PACKAGES.map((p) => ({ id: p.id, label: p.name })), "Paket"), durum: opt(Object.entries(PAY_STATES).map(([id, s]) => ({ id, label: s.label })), "Durum"), tur: opt(KINDS.map((k) => ({ id: k, label: k })), "Tür"), kim: opt(dealers.map((d) => ({ id: d.id, label: d.name, hint: d.city })), "Bayi") }
  // Rakamın dönemi ve dökümü: iade süzülünce ikisi de iadeyi anlatır
  const span = m != null ? monthYear(monthDate(m)) : `${NOW} ayda`, t = back ? sum.back : sum
  const why = { rows: [{ label: back ? "İade, KDV hariç" : "Ciro", v: t.net, text: moneyFull(t.net) }, { label: "KDV", v: t.vat, text: moneyFull(t.vat), op: "+" }, { label: back ? "İade" : "Tahsilat", text: moneyFull(t.gross), total: true }, ...(!back && sum.back.n ? [{ label: "İade, ayrıca", text: moneyFull(sum.back.gross), tone: "var(--ty-bad)" }] : [])], source: `${span} ${num(t.n)} ${back ? "iade" : "ödeme"}` }
  const pick = (k) => <Select key={k} size="sm" label={filters[k][0].label} all={filters[k][0].label} value={query[k] || null} options={query[k] ? [{ id: "", label: "Tümü" }, ...filters[k].slice(1)] : filters[k].slice(1)} onChange={(v) => setQuery({ [k]: v || null })} />
  const save = [{ id: "xlsx", label: "Excel", hint: num(rows.length), run: () => paymentsFile("xlsx", shown, rows.map(payRow)) }, { id: "csv", label: "CSV", run: () => paymentsFile("csv", shown, rows.map(payRow)) }]
  return (
    <div ref={box} className="gg-cash" data-lens={beside || undefined}>
      <Stage className="gg-shore">
        <Dune ref={dune} rows={found} all={all} month={query.ay} picked={no} slim={beside} onDay={grab} onPick={setNo} onMonth={(k) => setQuery({ ay: k })} />
        <Hero sub={<><span>{`${span}${back ? (m != null ? ", iade" : " iade") : ""}, KDV dahil`}</span>{!all && <Button size="sm" kind="ghost" onClick={clear}>Temizle</Button>}</>}>
          <Why {...why}><Num v={t.gross} kind="money" className="ty-big" /></Why>
        </Hero>
      </Stage>
      <Roll ref={roll} rows={rows} row={payRow} columns={tight} sort={sort} onSort={(k) => setSort(([a, d]) => [k, a === k ? -d : ["date", "gross", "net", "vat"].includes(k) ? -1 : 1])} picked={no} onPick={setNo} onView={view} empty="Eşleşen ödeme yok" label="Tahsilat defteri" pad={phone ? 150 : 76} />
      <Dock>
        <Find value={q} onChange={setQ} placeholder="Ara" style={{ width: phone ? "9rem" : "10.5rem" }} />
        {phone ? <Menu align="end" side="top" label="Süzgeç" items={["durum", "tur", "paket"].flatMap((k, i) => [...(i ? ["-"] : []), ...filters[k].slice(1).map((o) => ({ ...o, on: query[k] === o.id, run: () => setQuery({ [k]: query[k] === o.id ? null : o.id }) }))])}><Button kind="ghost" icon={FilterHorizontalIcon} tip="Süz" lit={!!(f.pkg || f.state || f.kind)} /></Menu> : <><hr />{["paket", ...(own ? [] : ["kim"]), "durum", "tur"].map(pick)}</>}
        <hr />
        {!phone && <Menu align="end" side="top" label="Sütunlar" items={COLS.map((c) => ({ id: c.key, label: c.title, on: cols.includes(c.key), run: () => toggle(c.key) }))}><Button kind="ghost" icon={LayoutThreeColumnIcon} tip="Sütunlar" /></Menu>}
        <Menu align="end" side="top" label="İndir" items={save}><Button kind="ghost" icon={Download04Icon} tip="İndir" /></Menu>
      </Dock>
      {no != null && <Slip no={no} onClose={() => setNo(null)} onPick={setNo} onPrint={() => setPrint(true)} />}
      {print && no != null && <PrintSlip p={payRow(no)} onDone={() => setPrint(false)} />}
    </div>
  )
}
