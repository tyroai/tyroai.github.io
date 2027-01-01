
export const NOTCH_RAIL_REM = 5.625
export const NOTCH_HANDLE_STRIP_REM = 1.375
export const NOTCH_BLEED_REM = 3.25

export const NOTCH_RAIL_H_REM = 2 * 1.5625 + 3 * 0.625 + 4 * 4.75

export const NOTCH_COLLAPSED_X = `${(((NOTCH_RAIL_REM - NOTCH_HANDLE_STRIP_REM) / NOTCH_RAIL_REM) * 100).toFixed(4)}%`
export const NOTCH_ENTER_X = "40%"

const NOTCH_EDGE_GAP_REM = 0.5
const NOTCH_TOP_MIN_REM = NOTCH_BLEED_REM + NOTCH_EDGE_GAP_REM
const NOTCH_TOP_MAX_REM = NOTCH_RAIL_H_REM + NOTCH_BLEED_REM + NOTCH_EDGE_GAP_REM
export const NOTCH_TOP = `max(${NOTCH_TOP_MIN_REM}rem, min(calc(50% - ${NOTCH_RAIL_H_REM / 2}rem), calc(100dvh - ${NOTCH_TOP_MAX_REM}rem)))`

export const NOTCH_SHELL_CLASS =
  "flex flex-col items-center gap-[0.625rem] px-[0.5625rem] py-[1.5625rem] text-[var(--notch-ink)]"
