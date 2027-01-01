import {
  acquireDataverseToken,
  refreshDataverseToken,
} from "@/freight/lib/auth/acquireToken";
import { DataverseError } from "./client";
import { FREIGHT_DATAVERSE_URL } from "@/lib/msal";
import { dvFetch, dvViaApi } from "@/lib/dvTransport";


const dataverseUrl = FREIGHT_DATAVERSE_URL.replace(/\/$/, "");

export const SHIP_DATE_FIELDS = [
  "mserp_dmoestimatedtimeofarrival",
  "mserp_dmonoraccepteddate",
  "mserp_dmoloadstartdate",
  "mserp_dmoloadenddate",
  "mserp_dmodeparturedatebl",
  "mserp_arrivaldate",
  "mserp_dmoarrivalconfirmdate",
  "mserp_dmodischargestartdate",
  "mserp_dmodischargeenddate",
] as const;

export const SHIP_RELATION_SET = "mserp_dmoaiprojectshiprelationentities";

const WRITABLE: Record<string, ReadonlySet<string>> = {
  [SHIP_RELATION_SET]: new Set<string>([
    "mserp_dmopaymentstatus",
    "mserp_dmoshipmentstatus",
    "mserp_dmodescription",
    ...SHIP_DATE_FIELDS,
  ]),
};

function extractError(body: unknown): string | undefined {
  if (!body || typeof body !== "object") return undefined;
  const o = body as Record<string, unknown>;
  if (o.error && typeof o.error === "object") {
    const e = o.error as Record<string, unknown>;
    if (typeof e.message === "string" && e.message) return e.message;
  }
  if (typeof o.Message === "string") return o.Message;
  if (typeof o.ExceptionMessage === "string") return o.ExceptionMessage;
  if (typeof o.message === "string") return o.message;
  return undefined;
}

async function authedPatch(url: string, body: unknown, retryAfter401 = true): Promise<Response> {
  const token = dvViaApi() ? "" : await acquireDataverseToken();
  const res = await dvFetch(url, {
    method: "PATCH",
    headers: {
      ...(token && { Authorization: `Bearer ${token}` }),
      "Content-Type": "application/json; charset=utf-8",
      Accept: "application/json",
      "OData-MaxVersion": "4.0",
      "OData-Version": "4.0",
      Prefer: "return=minimal",
    },
    body: JSON.stringify(body),
  });
  if (res.status === 401 && retryAfter401) {
    try {
      await refreshDataverseToken();
      return authedPatch(url, body, false);
    } catch {
    }
  }
  return res;
}

export async function patchRecord(
  entitySet: string,
  id: string,
  patch: Record<string, unknown>
): Promise<Record<string, unknown>> {
  const allowed = WRITABLE[entitySet];
  if (!allowed) {
    throw new Error(`writeClient: "${entitySet}" yazılabilir tablolar arasında değil`);
  }
  if (!id) throw new Error("writeClient: kayıt kimliği boş");

  const body: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(patch)) {
    if (v === undefined) continue;
    if (!allowed.has(k)) {
      throw new Error(`writeClient: "${k}" alanı ${entitySet} için yazılabilir değil`);
    }
    body[k] = v;
  }
  if (Object.keys(body).length === 0) return {};

  const url = `${dataverseUrl}/api/data/v9.2/${entitySet}(${id})`;
  const res = await authedPatch(url, body);

  if (!res.ok) {
    let detail: string | undefined;
    try {
      const text = await res.text();
      detail = text ? extractError(JSON.parse(text)) ?? text.slice(0, 300) : undefined;
    } catch {
    }
    throw new DataverseError(
      detail ?? `Dataverse ${res.status} döndü`,
      res.status,
      undefined
    );
  }
  return body;
}
