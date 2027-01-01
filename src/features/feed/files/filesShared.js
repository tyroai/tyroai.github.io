export const FILES = ["Files.Read.All"]
export const SITES = ["Sites.Read.All"]
export const NO_KEYS = new Set()
export const rowKey = (it) => `${it.driveId}::${it.itemId ?? it.id}`

export const meOf = (account) =>
  account
    ? {
        id: account.localAccountId,
        upn: account.username,
        email: account.username,
        name: account.name,
      }
    : null
