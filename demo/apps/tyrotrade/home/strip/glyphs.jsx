// Şamandıra işaretleri: her olay türü 18 x 18 tek çizgi. Aynı gemi gövdesi, yanında olan şey.
import { ModeIcon } from "../marks.jsx"

const HULL = "M2 10.500H16L14 15H4.500Z"
const D = {
  arrive: [HULL, "M9 7V2M6.500 4.700L9 7.200L11.500 4.700"],
  berth: ["M2 10.500H12L10.500 15H4Z", "M15 3V16.500M12.500 5H15"],
  finish: [HULL, "M9 7.500V2M6.500 4.300L9 1.800L11.500 4.300"],
  demurrage: ["M4.500 2H13.500M4.500 16H13.500M5.500 2C5.500 6.500 12.500 7.500 12.500 16M12.500 2C12.500 6.500 5.500 7.500 5.500 16"],
  laycan: ["M6.500 2.500H3.500V15.500H6.500", "M8 9H15M12 6L15 9L12 12"],
  laycanEnd: ["M11.500 2.500H14.500V15.500H11.500", "M3 9H10M7 6L10 9L7 12"],
  loading: [HULL, "M6 8V4H12V8"],
  document: ["M4 2H10.500L14 5.500V16H4Z", "M10.500 2V5.500H14M6.500 9H11.500M6.500 12H10"],
  offer: ["M2.500 8.500L8.500 2.500H15.500V9.500L9.500 15.500Z", "M12.300 5.700V5.750"],
}
/** Gemi dışında varış, yükleme ve teslim kendi taşıtıyla gösterilir */
export const Glyph = ({ kind, mode = "ship" }) => mode !== "ship" && ["arrive", "berth", "finish", "loading"].includes(kind) ? <ModeIcon mode={mode} size={19} /> : <svg viewBox="0 0 18 18" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.400" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{D[kind].map((d) => <path key={d} d={d} />)}</svg>
