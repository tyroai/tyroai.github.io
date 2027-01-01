
function readStr(r: Record<string, unknown>, k: string): string {
  const v = r[k];
  return typeof v === "string" ? v : v == null ? "" : String(v);
}

function isUsableName(v: string): boolean {
  const t = v.trim();
  return t.length > 0 && t !== "—" && !/^\d[\d\s,.]*$/.test(t);
}

const MV_RE = /(?:^|[/\s])M[./]?\s?V\.?\s+([^/]+)/i;
const PLACEHOLDER_RE = /^(TBN|TBA)\b/i;

export function vesselFromProjectName(name: string | null | undefined): string {
  const m = (name ?? "").match(MV_RE);
  if (!m) return "";
  const v = m[1].split(/\s[-–]\s/)[0].trim();
  return isUsableName(v) && !PLACEHOLDER_RE.test(v) ? v : "";
}

export function buildProjectNameLookup(
  projectRows: Record<string, unknown>[],
  subProjectRows: Record<string, unknown>[]
): Map<string, string> {
  const out = new Map<string, string>();
  for (const p of projectRows) {
    const id = readStr(p, "mserp_projid").trim();
    const name = readStr(p, "mserp_projname").trim();
    if (id && name) out.set(id, name);
  }
  for (const sp of subProjectRows) {
    const id = readStr(sp, "mserp_subprojectid").trim();
    const parent = out.get(readStr(sp, "mserp_projid").trim());
    if (id && parent && !out.has(id)) out.set(id, parent);
  }
  return out;
}

export function buildVesselLabelLookup(
  shipRows: Record<string, unknown>[],
  projectNames: ReadonlyMap<string, string>
): Map<string, string> {
  const out = new Map<string, string>();
  for (const s of shipRows) {
    const projectNo = readStr(s, "mserp_tryshipprojid").trim();
    if (!projectNo || out.has(projectNo)) continue;
    const fv = s["mserp_vessel@OData.Community.Display.V1.FormattedValue"];
    const label = [
      readStr(s, "mserp_vesselname"),
      typeof fv === "string" ? fv : "",
    ].find(isUsableName);
    if (label) out.set(projectNo, label.trim());
  }
  for (const [projectNo, name] of projectNames) {
    if (out.has(projectNo)) continue;
    const v = vesselFromProjectName(name);
    if (v) out.set(projectNo, v);
  }
  return out;
}
