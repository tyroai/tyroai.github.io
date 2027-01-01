const VIRTUAL = /teams|microsoft|online|çevrim ?içi|zoom|meet/i

export const physicalPlace = (event) => {
  const loc = (event.location || "").trim()
  return loc && !VIRTUAL.test(loc) ? loc : null
}
