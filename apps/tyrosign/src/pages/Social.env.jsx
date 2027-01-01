// İşin yaşadığı yer: profil, akış, toplantı, sohbet. Kimsenin arayüzünü taklit etmeden, görsel orada nasıl duracaksa öyle.
import { HugeiconsIcon } from "@hugeicons/react"
import CallEnd01Icon from "@hugeicons/core-free-icons/CallEnd01Icon"
import Comment01Icon from "@hugeicons/core-free-icons/Comment01Icon"
import ComputerScreenShareIcon from "@hugeicons/core-free-icons/ComputerScreenShareIcon"
import Mic01Icon from "@hugeicons/core-free-icons/Mic01Icon"
import SentIcon from "@hugeicons/core-free-icons/SentIcon"
import ThumbsUpIcon from "@hugeicons/core-free-icons/ThumbsUpIcon"
import Video01Icon from "@hugeicons/core-free-icons/Video01Icon"
import { Mark, portraitUrl } from "../brand/index.js"
import { Surface } from "../cards/index.jsx"
import { identity } from "../state/index.js"

const Icon = ({ of, size = 40 }) => <HugeiconsIcon icon={of} size={size} strokeWidth={1.5} />
const Round = ({ me, dark, size }) => <span className="sgs-round" style={{ width: size, height: size }}><Surface identity={me} surface="avatar" dark={dark} label="" /></span>
const role = (i) => (i.lang === "en" ? i.roleEn || i.role : i.role)

const Profile = ({ me, dark }) => (
  <div className="sgs-sheet sgs-profile"><Round me={me} dark={dark} size={316} /><b>{me.name}</b><span>{role(me)}, {me.companyName}</span><i /><i /><div><Mark company={me.companyId} size={64} color="currentColor" />{me.companyName}</div></div>
)
const Feed = ({ me, dark }) => (
  <div className="sgs-sheet sgs-feed"><header><Round me={me} dark={dark} size={92} /><div><b>{me.name}</b><span>{role(me)}</span></div></header><footer>{[ThumbsUpIcon, Comment01Icon, SentIcon].map((x, k) => <span key={k}><Icon of={x} size={46} /><i /></span>)}</footer></div>
)
/** Toplantı: ortada kilden bir büst oturur, altta denetimler; eserin kişiden artakalan yeri budur */
const Meeting = () => (
  <div className="sgs-meet">
    <svg viewBox="0 0 1920 1080" aria-hidden="true">
      <defs>
        <radialGradient id="sgs-head" cx=".34" cy=".26" r=".86"><stop offset="0" stopColor="#fbf7f3" /><stop offset=".42" stopColor="#d9d0c9" /><stop offset=".8" stopColor="#968a82" /><stop offset="1" stopColor="#6d625c" /></radialGradient>
        <radialGradient id="sgs-body" gradientUnits="userSpaceOnUse" cx="800" cy="700" r="560"><stop offset="0" stopColor="#f6f1ec" /><stop offset=".4" stopColor="#d3c9c2" /><stop offset="1" stopColor="#7d726b" /></radialGradient>
        <linearGradient id="sgs-neck" x2="0" y2="1"><stop offset="0" stopColor="#6d625c" /><stop offset="1" stopColor="#b9aea6" /></linearGradient>
        <filter id="sgs-soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="38" /></filter>
      </defs>
      <g filter="url(#sgs-soft)" opacity=".4" transform="translate(52 48)"><ellipse cx="960" cy="470" rx="142" ry="182" /><path d="M560 1120c4-250 120-352 290-384h220c170 32 286 134 290 384Z" /></g>
      <path d="M886 560h148v130c0 60-148 60-148 0Z" fill="url(#sgs-neck)" />
      <path d="M560 1120c4-250 110-356 262-392 34-8 56-22 66-44 34 42 110 42 144 0 10 22 32 36 66 44 152 36 258 142 262 392Z" fill="url(#sgs-body)" />
      <path d="M960 284c88 0 142 66 142 166 0 112-68 196-142 196s-142-84-142-196c0-100 54-166 142-166Z" fill="url(#sgs-head)" />
    </svg>
    <div>{[Mic01Icon, Video01Icon, ComputerScreenShareIcon].map((x, k) => <span key={k}><Icon of={x} size={34} /></span>)}<span data-end=""><Icon of={CallEnd01Icon} size={34} /></span></div>
  </div>
)
/** Sohbet listesi: senin yuvarlağın ötekilerin arasında, gerçek küçüklüğünde */
const Chat = ({ me, dark, mates }) => (
  <div className="sgs-sheet sgs-chat">{[mates[0], null, mates[1], mates[2]].map((id, k) => { const i = id && identity(id); return <div key={k} data-me={!i || undefined}>{i ? <span className="sgs-round" style={{ width: 128, height: 128 }}><img src={portraitUrl(i, { size: 160, dark })} alt="" /></span> : <Round me={me} dark={dark} size={128} />}<p>{i ? <b><u style={{ width: `${42 + k * 9}%` }} /></b> : <b>{me.name}</b>}<i style={{ width: `${88 - k * 13}%` }} /></p></div> })}</div>
)
export function Env({ kind, me, dark, mates }) {
  if (kind === "cover") return <Profile me={me} dark={dark} />
  if (kind === "post") return <Feed me={me} dark={dark} />
  if (kind === "background") return <Meeting />
  return <Chat me={me} dark={dark} mates={mates} />
}
