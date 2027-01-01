
export const NOTCH_RAIL_REM = 5.625
export const NOTCH_HANDLE_STRIP_REM = 1.375
export const NOTCH_BLEED_REM = 3.25

export const NOTCH_RAIL_H_REM = 2 * 1.5625 + 2 * 0.625 + 3 * 4.75

export const NOTCH_COLLAPSED_X = `${(((NOTCH_RAIL_REM - NOTCH_HANDLE_STRIP_REM) / NOTCH_RAIL_REM) * 100).toFixed(4)}%`
export const NOTCH_ENTER_X = "40%"

export const NOTCH_TOP = "calc(50% + 2rem)"

export const NOTCH_SHELL_CLASS =
  "flex flex-col items-center gap-[0.625rem] px-[0.5625rem] py-[1.5625rem] text-[var(--notch-ink)]"
