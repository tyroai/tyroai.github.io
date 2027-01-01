import { getDataverseClient } from "./index";
import { PROJECT_COLUMNS, PROJECT_LINE_COLUMNS, SHIP_COLUMNS } from "./columnOrder";
import { replaceCachedRowsFor } from "@/freight/lib/storage/entityCache";


const SHIP_SET = "mserp_dmoaiprojectshiprelationentities";
const PROJECT_SET = "mserp_extdmoprojecttableentities";
const LINES_SET = "mserp_dmoaiprojectlineentities";
const SHIP_ID = "mserp_dmoaiprojectshiprelationentityid";

function odataString(value: string): string {
  return `'${value.replace(/'/g, "''")}'`;
}

export interface ProjectRefreshResult {
  ship: number;
  project: number;
  lines: number;
}

export async function refreshProject(projectNo: string): Promise<ProjectRefreshResult> {
  const client = getDataverseClient();
  const id = odataString(projectNo);

  const [ship, project, lines] = await Promise.all([
    client.list<Record<string, unknown>>(SHIP_SET, {
      $select: SHIP_COLUMNS.join(","),
      $filter: `mserp_dmoshipprojid eq ${id}`,
    }),
    client.list<Record<string, unknown>>(PROJECT_SET, {
      $select: PROJECT_COLUMNS.join(","),
      $filter: `mserp_projid eq ${id}`,
    }),
    client.list<Record<string, unknown>>(LINES_SET, {
      $select: PROJECT_LINE_COLUMNS.join(","),
      $filter: `mserp_projid eq ${id}`,
    }),
  ]);

  replaceCachedRowsFor(SHIP_SET, "mserp_dmoshipprojid", projectNo, ship.value, {
    idField: SHIP_ID,
    merge: (fresh, previous) => {
      if (!previous) return fresh;
      if (String(fresh.mserp_vessel ?? "") !== String(previous.mserp_vessel ?? "")) return fresh;
      const out = { ...fresh };
      if (previous.mserp_vesselname !== undefined) out.mserp_vesselname = previous.mserp_vesselname;
      if (previous.mserp_imonumber !== undefined) out.mserp_imonumber = previous.mserp_imonumber;
      return out;
    },
  });
  replaceCachedRowsFor(PROJECT_SET, "mserp_projid", projectNo, project.value);
  replaceCachedRowsFor(LINES_SET, "mserp_projid", projectNo, lines.value);

  return { ship: ship.value.length, project: project.value.length, lines: lines.value.length };
}
