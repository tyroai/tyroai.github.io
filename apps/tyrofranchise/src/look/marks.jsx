// Tanınan küçük çizimler: dükkân, ürün, yıldız, aktivite türü. Ekranda yazının yerini bunlar tutar.
import { memo } from "react"
import { Icon } from "@tyro/ui"
import BubbleChatIcon from "@hugeicons/core-free-icons/BubbleChatIcon"
import CashierIcon from "@hugeicons/core-free-icons/CashierIcon"
import PackageIcon from "@hugeicons/core-free-icons/PackageIcon"
import Calendar03Icon from "@hugeicons/core-free-icons/Calendar03Icon"
import GiftIcon from "@hugeicons/core-free-icons/GiftIcon"
import Analytics01Icon from "@hugeicons/core-free-icons/Analytics01Icon"
import Wrench01Icon from "@hugeicons/core-free-icons/Wrench01Icon"
import FlashIcon from "@hugeicons/core-free-icons/FlashIcon"
import FilterIcon from "@hugeicons/core-free-icons/FilterIcon"
import SecurityCheckIcon from "@hugeicons/core-free-icons/SecurityCheckIcon"
import ToolsIcon from "@hugeicons/core-free-icons/ToolsIcon"
import CloudUploadIcon from "@hugeicons/core-free-icons/CloudUploadIcon"
import RouterIcon from "@hugeicons/core-free-icons/RouterIcon"
import CctvCameraIcon from "@hugeicons/core-free-icons/CctvCameraIcon"
import DropletIcon from "@hugeicons/core-free-icons/DropletIcon"
import SunCloud02Icon from "@hugeicons/core-free-icons/SunCloud02Icon"
import Plant01Icon from "@hugeicons/core-free-icons/Plant01Icon"
import SatelliteIcon from "@hugeicons/core-free-icons/SatelliteIcon"
import Location01Icon from "@hugeicons/core-free-icons/Location01Icon"
import TireIcon from "@hugeicons/core-free-icons/TireIcon"
import DeliveryTruck01Icon from "@hugeicons/core-free-icons/DeliveryTruck01Icon"
import ThermometerColdIcon from "@hugeicons/core-free-icons/ThermometerColdIcon"
import ShoppingBag01Icon from "@hugeicons/core-free-icons/ShoppingBag01Icon"
import QrCodeIcon from "@hugeicons/core-free-icons/QrCodeIcon"
import CallIcon from "@hugeicons/core-free-icons/CallIcon"
import Mail01Icon from "@hugeicons/core-free-icons/Mail01Icon"
import Mortarboard01Icon from "@hugeicons/core-free-icons/Mortarboard01Icon"
import UserGroupIcon from "@hugeicons/core-free-icons/UserGroupIcon"
import { PACKAGES, TIERS } from "@/state/index.js"

const MARKS = { sohbet: BubbleChatIcon, kasa: CashierIcon, kutu: PackageIcon, takvim: Calendar03Icon, hediye: GiftIcon, rapor: Analytics01Icon, bakim: Wrench01Icon, enerji: FlashIcon, filtre: FilterIcon, kalkan: SecurityCheckIcon, usta: ToolsIcon, bulut: CloudUploadIcon, ag: RouterIcon, kamera: CctvCameraIcon, damla: DropletIcon, hava: SunCloud02Icon, toprak: Plant01Icon, uydu: SatelliteIcon, konum: Location01Icon, lastik: TireIcon, filo: DeliveryTruck01Icon, soguk: ThermometerColdIcon, paket: ShoppingBag01Icon, menu: QrCodeIcon }
/** Ürün: kendi renginde küçük kare (i: ürün sırası) */
export const Tile = ({ i, s = 30, tip }) => { const p = PACKAGES[i]; return <i className="fw-pul" style={{ "--tone": p.tone, width: s, height: s }} data-tip={tip ? p.name : undefined}><Icon of={MARKS[p.icon]} size={Math.round(s * 0.56)} /></i> }
export const Prod = ({ i, s = 30, sub, onClick }) => { const p = PACKAGES[i], inner = <><Tile i={i} s={s} /><span><b>{p.name}</b>{sub !== null && <small>{sub ?? p.note}</small>}</span></>; return onClick ? <button type="button" className="fw-kim" onClick={onClick}>{inner}</button> : <span className="fw-kim">{inner}</span> }

const KIND = { ziyaret: Location01Icon, telefon: CallIcon, toplanti: UserGroupIcon, eposta: Mail01Icon, egitim: Mortarboard01Icon }
export const Kind = ({ t }) => <i className="fr-tur" data-t={t}><Icon of={KIND[t]} size={15} /></i>

/** Kademe: Işık 1, Alev 2, Yıldız 3 yıldız */
export const Stars = ({ tier }) => { const n = TIERS.findIndex((t) => t.id === tier) + 1; return <span className="fr-yildiz" role="img" aria-label={`${tier} kademesi`} data-tip={`${tier} kademesi`}>{[1, 2, 3].map((k) => <svg key={k} viewBox="0 0 12 12" data-d={k <= n || undefined}><path d="m6 .9 1.55 3.25 3.55.48-2.6 2.46.64 3.52L6 8.900l-3.140 1.710.64-3.520L.9 4.630l3.550-.480Z" /></svg>)}</span> }

const scallop = (x, y, w, n, h) => { const s = w / n; return Array.from({ length: n }, (_, k) => ({ x: x + k * s, d: `M${x + k * s} ${y}h${s}v${h}a${s / 2} ${s / 2} 0 0 1-${s} 0Z` })) }
/** Küçük dükkân: tentesinin rengi bayinin durumu. m: parlak · dengeli · sonuyor · tomurcuk */
export const Shop = memo(function Shop({ m = "dengeli", front = 0, s = 34 }) {
  const roof = front % 4
  return (
    <svg className="fr-dukkan" data-m={m} width={s} height={s} viewBox="0 0 40 40" aria-hidden="true">
      {roof === 1 ? <path className="kat" d="M5.500 12 20 4.500 34.500 12Z" /> : roof === 2 ? <rect className="kat" x="8" y="5" width="24" height="9" rx="1.500" /> : roof === 3 ? <path className="kat" d="M6 12q14-10 28 0Z" /> : <rect className="kat" x="5.500" y="7.500" width="29" height="5" rx="1.500" />}
      <rect className="duvar" x="6" y="11.500" width="28" height="24" rx="1.500" />
      {front % 2 ? <><rect className="cam" x="17.500" y="21.500" width="13" height="9.500" rx="1" /><rect className="kapi" x="9" y="21.500" width="6.500" height="14" rx="1" /></> : <><rect className="cam" x="9.500" y="21.500" width="13" height="9.500" rx="1" /><rect className="kapi" x="24.500" y="21.500" width="6.500" height="14" rx="1" /></>}
      {scallop(4, 12.500, 32, 6, 4.200).map((q, k) => <path key={k} d={q.d} fill={k % 2 ? "var(--tente-2)" : "var(--tente)"} stroke="var(--fr-line)" strokeWidth=".5" />)}
      <rect className="yer" x="2.500" y="35.300" width="35" height="1.900" rx=".95" />
    </svg>
  )
})
/** Büyük dükkân: tabelada bayinin adı, vitrinde en çok sattığı üç ürün */
export const Storefront = memo(function Storefront({ d, h = 128 }) {
  const top = d.mix.map((n, i) => [n, i]).filter(([n]) => n).sort((a, b) => b[0] - a[0]).slice(0, 3).map(([, i]) => i), f = d.front % 4, right = d.front % 2, W = 250, doorX = right ? 34 : 190, winX = right ? 72 : 30, name = d.name, font = Math.min(14, Math.max(11, 1550 / h), 126 / (name.length * 0.56)) // tabela 90 pikselden alçak çizimde boş kalır
  return (
    <svg className="fr-dukkan" data-m={d.mood} viewBox={`0 0 ${W} 128`} height={h} width="100%" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
      {f === 1 ? <path className="kat" d="M22 26 125 5l103 21Z" /> : f === 2 ? <><rect className="kat" x="52" y="5" width="146" height="24" rx="3" />{[70, 98, 126, 154].map((x) => <rect key={x} className="cam" x={x} y="11" width="18" height="12" rx="2" />)}</> : f === 3 ? <path className="kat" d="M24 26Q125-8 226 26Z" /> : <rect className="kat" x="19" y="15" width="212" height="11" rx="3" />}
      <rect className="duvar" x="22" y="24" width="206" height="96" rx="3" />
      <rect className="tabela" x="58" y="30" width="134" height="17" rx="4" /><text className="tabelaad" x="125" y={38.5 + font * 0.35} textAnchor="middle" fontSize={font}>{h < 90 ? "" : name}</text>
      <rect className="cam" x={winX} y="66" width="148" height="44" rx="3" /><path className="isik" d={`M${winX + 12} 66h22l-26 44h-8v-26Z`} opacity=".8" />
      {top.map((i, k) => <g key={i} transform={`translate(${winX + 20 + k * 40} 79)`} style={{ "--tone": PACKAGES[i].tone }}><rect width="28" height="28" rx="7.500" fill="color-mix(in srgb, var(--tone) 16%, var(--ty-paper))" stroke="color-mix(in srgb, var(--tone) 30%, var(--ty-paper))" /><g style={{ color: "var(--tone)" }}><Icon of={MARKS[PACKAGES[i].icon]} size={17} x="5.500" y="5.500" /></g></g>)}
      <rect className="kapi" x={doorX} y="68" width="26" height="52" rx="3" /><circle cx={right ? doorX + 21 : doorX + 5} cy="95" r="1.700" fill="var(--ty-paper)" />
      {scallop(16, 52, 218, 12, 7).map((q, k) => <path key={k} d={q.d} fill={k % 2 ? "var(--tente-2)" : "var(--tente)"} stroke="var(--fr-line)" strokeWidth=".7" />)}
      <rect className="yer" x="2" y="119.500" width="246" height="4.500" rx="2.250" />
      <g transform={`translate(${right ? 232 : 8} 104)`}><ellipse className="yaprak" cx="5" cy="2" rx="6.500" ry="8" /><path className="saksi" d="M0 8h10l-1.500 8h-7Z" /></g>
      {d.mood === "tomurcuk" && <path d="M22 26Q74 38 125 27T228 26" fill="none" stroke="var(--fr-new)" strokeWidth="1.400" />}
    </svg>
  )
})
