import { createContext } from "react"

export const DetailFrameContext = createContext({ onClose: null, avatar: null, inSheet: false })

export const SecurityEditContext = createContext({
  rowsByUpn: new Map(),
  myUpn: "",
  save: async (row) => row,
  remove: async () => {},
})
