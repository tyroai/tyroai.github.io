
export const accountOf = (instance, key) =>
  key ? (instance.getAllAccounts().find((a) => a.homeAccountId === key) ?? null) : null

export const tempId = () =>
  `tmp-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
