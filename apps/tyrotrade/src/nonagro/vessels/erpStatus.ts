import type { Project } from "@/freight/lib/dataverse/entities";
import { isOpenStatus } from "@/freight/lib/selectors/overview";

export type ErpStatusKey =
  | "tbn"
  | "nominated"
  | "commenced"
  | "completed"
  | "closed"
  | "cancelled"
  | "other"
  | "projOpen"
  | "projClosed";

export interface ErpStatus {
  key: ErpStatusKey;
  raw: string;
  terminal: boolean;
}

const VESSEL: Record<string, ErpStatusKey> = {
  "To Be Nominated": "tbn",
  Nominated: "nominated",
  Commenced: "commenced",
  Completed: "completed",
  Closed: "closed",
  Cancelled: "cancelled",
};

const TERMINAL: ReadonlySet<ErpStatusKey> = new Set(["completed", "closed", "cancelled", "projClosed"]);

export function erpStatusOf(p: Pick<Project, "vesselPlan" | "status">): ErpStatus {
  const vs = (p.vesselPlan?.vesselStatus ?? "").trim();
  if (vs) {
    const key = VESSEL[vs] ?? "other";
    return { key, raw: vs, terminal: TERMINAL.has(key) };
  }
  const key: ErpStatusKey = isOpenStatus(p.status) ? "projOpen" : "projClosed";
  return { key, raw: (p.status ?? "").trim(), terminal: TERMINAL.has(key) };
}
