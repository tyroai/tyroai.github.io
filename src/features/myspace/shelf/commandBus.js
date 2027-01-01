let handler = null

export function setBoardCommand(fn) {
  handler = fn
  return () => {
    if (handler === fn) handler = null
  }
}

export const runBoardCommand = (text) => Boolean(handler?.(text))
