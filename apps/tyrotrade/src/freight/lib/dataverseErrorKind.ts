export type DataverseErrorKind = "permission" | "generic";

export function dataverseErrorKind(message: string | null): DataverseErrorKind {
  if (!message) return "generic";
  const m = message.toLowerCase();
  if (m.includes("is missing prv") || m.includes("missing privilege")) return "permission";
  if (m.includes("you do not have permission to execute") || m.includes("finance and operations administrator")) {
    return "permission";
  }
  if (m.includes("403") && (m.includes("privilege") || m.includes("principal user"))) {
    return "permission";
  }
  return "generic";
}

export function missingPrivilege(message: string | null): string | null {
  if (!message) return null;
  const m = /\b(prv[A-Za-z_]+)\b/.exec(message);
  return m ? m[1] : null;
}

export function missingPrivilegeTable(message: string | null): string | null {
  const priv = missingPrivilege(message);
  if (!priv) return null;
  const m = /^prv(?:Read|Write|Create|Delete|Append|AppendTo|Assign|Share)(.+)$/.exec(priv);
  return m ? m[1] : null;
}
