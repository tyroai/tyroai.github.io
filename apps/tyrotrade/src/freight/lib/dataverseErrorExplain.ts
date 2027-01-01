import { FREIGHT_DATAVERSE_URL, msalInstance } from "@/lib/msal";
import { missingPrivilege, missingPrivilegeTable } from "@/freight/lib/dataverseErrorKind";

export type ExplainedKind =
  | "fo-permission"
  | "fo-company"
  | "dv-no-role"
  | "dv-permission"
  | "dv-not-member"
  | "generic";

export interface ExplainedError {
  kind: ExplainedKind;
  env: string;
  envUrl: string;
  entity: string | null;
  operation: string | null;
  company: string | null;
  table: string | null;
  privilege: string | null;
  raw: string;
}

export function envLabel(url: string): string {
  try {
    return new URL(url).hostname.split(".")[0] || url;
  } catch {
    return url;
  }
}

const FO_ENTITY = /you do not have permission to execute\s+([A-Za-z0-9_]+)\s+([A-Za-z]+)/i;
const FO_ADMIN = /finance and operations administrator/i;
const COMPANY =
  /\b(?:company|legal entity|dataareaid)\s*(?:=|:)?\s*['"]?([A-Za-z0-9]{2,8})['"]?/i;
const ACCESSISH = /access|permission|authori[sz]ed|not allowed/i;
const NOT_MEMBER = /not a member of the organization|user is disabled|is not licensed/i;

export function explainDataverseError(
  message: string | null | undefined,
  opts: { envUrl?: string } = {},
): ExplainedError {
  const raw = message ?? "";
  const envUrl = opts.envUrl ?? FREIGHT_DATAVERSE_URL;
  const base: ExplainedError = {
    kind: "generic",
    env: envLabel(envUrl),
    envUrl,
    entity: null,
    operation: null,
    company: null,
    table: null,
    privilege: null,
    raw,
  };
  if (!raw) return base;

  if (NOT_MEMBER.test(raw)) return { ...base, kind: "dv-not-member" };

  const privilege = missingPrivilege(raw);
  if (privilege) {
    const table = missingPrivilegeTable(raw);
    const kind = /roleCount=0\b/i.test(raw) ? "dv-no-role" : "dv-permission";
    return { ...base, kind, privilege, table };
  }

  const fo = FO_ENTITY.exec(raw);
  const company = ACCESSISH.test(raw) ? COMPANY.exec(raw) : null;
  if (company) {
    return {
      ...base,
      kind: "fo-company",
      company: company[1].toUpperCase(),
      entity: fo?.[1] ?? null,
      operation: fo?.[2] ?? null,
    };
  }
  if (fo || FO_ADMIN.test(raw)) {
    return { ...base, kind: "fo-permission", entity: fo?.[1] ?? null, operation: fo?.[2] ?? null };
  }
  return base;
}

type Translate = (key: string) => string;

function fill(s: string, e: ExplainedError): string {
  return s
    .replace(/\{entity\}/g, e.entity ?? "—")
    .replace(/\{company\}/g, e.company ?? "—")
    .replace(/\{table\}/g, e.table ?? "—")
    .replace(/\{env\}/g, e.env);
}

export function explainText(
  e: ExplainedError,
  t: Translate,
): { headline: string | null; action: string | null } {
  if (e.kind === "generic") return { headline: null, action: null };
  const key = {
    "fo-permission": e.entity ? "dverr.fo" : "dverr.foPlain",
    "fo-company": "dverr.foCompany",
    "dv-no-role": "dverr.dvNoRole",
    "dv-permission": "dverr.dv",
    "dv-not-member": "dverr.dvNotMember",
  }[e.kind];
  return { headline: fill(t(`${key}.title`), e), action: fill(t(`${key}.action`), e) };
}

function sessionUser(): string {
  try {
    const acc = msalInstance.getActiveAccount() ?? msalInstance.getAllAccounts()[0];
    return acc?.username ?? "—";
  } catch {
    return "—";
  }
}

function stamp(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

export function buildErrorReport(title: string, e: ExplainedError, t: Translate): string {
  const { headline, action } = explainText(e, t);
  const version = import.meta.env.VITE_APP_VERSION || "dev";
  return [
    `tyro Trade · ${title}`,
    headline ? `${t("dverr.rep.what")}: ${headline}` : null,
    action ? `${t("dverr.rep.todo")}: ${action}` : null,
    `${t("dverr.rep.user")}: ${sessionUser()}`,
    `${t("dverr.rep.env")}: ${e.env} (${e.envUrl})`,
    e.entity ? `F&O entity: ${e.entity}${e.operation ? ` (${e.operation})` : ""}` : null,
    e.company ? `${t("dverr.rep.company")}: ${e.company}` : null,
    e.table ? `${t("dverr.rep.table")}: ${e.table}` : null,
    e.privilege ? `${t("dverr.rep.priv")}: ${e.privilege}` : null,
    `${t("dverr.rep.when")}: ${stamp(new Date())} · v${version}`,
    "",
    `${t("dverr.rep.raw")}:`,
    e.raw,
  ]
    .filter((x) => x !== null)
    .join("\n");
}

export function refreshErrorToastProps(title: string, message: string | null | undefined, t: Translate) {
  const e = explainDataverseError(message);
  const { headline, action } = explainText(e, t);
  return {
    title,
    detail: message ?? undefined,
    explain: { headline, action, detailsLabel: t("dverr.details") },
    copy: { text: buildErrorReport(title, e, t), label: t("dverr.copy"), copiedLabel: t("dverr.copied") },
  };
}
