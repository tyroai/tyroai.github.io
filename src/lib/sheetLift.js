export const KEYBOARD_GAP = 8

export function sheetLift({ keyboardUp, height, keyboardOffset }) {
  if (!keyboardUp || !(height > 0)) return undefined
  return {
    bottom: keyboardOffset,
    maxHeight: Math.max(height - KEYBOARD_GAP, 0),
    paddingBottom: "0.75rem",
  }
}
