
export function healthReasons({ signedOutMarker, source, msalConfigured }) {
  const out = []
  if (signedOutMarker) out.push("security.health.sso")
  if (source !== "dataverse") out.push("security.health.catalog")
  if (!msalConfigured) out.push("security.health.mock")
  return out
}

export function reportLines(t, f) {
  const yesNo = f.isAdmin === true ? t("security.yes") : t("security.no")
  return [
    t("security.sec.entra"),
    `  ${t("security.identity.upn")}: ${f.session.upn}`,
    `  ${t("security.identity.name")}: ${f.session.name}`,
    `  ${t("security.identity.tenant")}: ${f.session.tenantId}`,
    `  ${t("security.admin.app")}: ${yesNo}`,
    `  ${t("security.auth.login")}: ${f.scopes.join(" ")}`,
    `  ${t("security.auth.silentSso")}: ${f.session.signedOutMarker ? t("security.auth.silentSso.off") : t("security.auth.silentSso.on")}`,
    t("security.sec.dataverse"),
    `  ${t("security.storage.catalogSource")}: ${f.source}`,
    `  ${t("security.auth.dataverse")}: ${f.dataverseUrl}`,
    `  ${t("security.agents.open")}: ${f.openAgents} / ${f.totalAgents}`,
    t("security.sec.copilot"),
    `  ${t("security.auth.copilot")}: ${f.copilotScope}`,
    t("security.sec.browser"),
    `  ${t("security.identity.accounts")}: ${f.session.accounts}`,
  ]
}
