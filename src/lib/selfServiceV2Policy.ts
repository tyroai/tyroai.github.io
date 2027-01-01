export const SELF_SERVICE_V2_PAGE = Object.freeze({
  enabled: true,
  audience: "*" as const,
})

export const SELF_SERVICE_DV_PAGE = Object.freeze({
  enabled: true,
  audience: "admins" as const,
})
