let resolve
export const bellReady = new Promise((r) => {
  resolve = r
})

export const bellHandoff = { focused: false, open: false }

export const markBellIntent = () => resolve()
