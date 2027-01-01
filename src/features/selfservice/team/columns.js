export const COL = {
  status: "hidden w-52 shrink-0 @[56rem]/ss:block",
  statusWide: "hidden w-[21.75rem] shrink-0 @[56rem]/ss:block",
  balance: "hidden w-32 shrink-0 @[56rem]/ss:block",
  tenure: "hidden w-16 shrink-0 @[56rem]/ss:block",
}

export const ROW = "grid grid-cols-[var(--ncol)_minmax(0,1fr)]"
export const cols = (n) => ({ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` })
