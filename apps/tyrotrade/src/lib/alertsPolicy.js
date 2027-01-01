export const ALERTS = {
  enabled: true,

  maxInModal: 3,

  minAbsUsd: 1000,

  showAfterLoadMs: 120_000,

  closingWindowDays: 0,

  staleAfterMs: 6 * 60 * 60 * 1000,

  rescanAfterMs: 0,

  mailFrom: "",

  mailCc: "",

  rules: {
    "fixed-costs-overspend": { enabled: true, notify: true },
  },
}

export function ruleEnabled(id) {
  return Boolean(ALERTS.enabled && ALERTS.rules[id]?.enabled)
}

export function ruleNotifies(id) {
  return Boolean(ruleEnabled(id) && ALERTS.rules[id]?.notify)
}
