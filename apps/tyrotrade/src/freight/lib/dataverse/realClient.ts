import {
  acquireDataverseToken,
  refreshDataverseToken,
} from "@/freight/lib/auth/acquireToken";
import {
  DataverseError,
  DataverseNotFoundError,
  type DataverseClient,
  type DataverseListResponse,
} from "./client";
import { odataQueryString, type ODataQuery } from "./odata";
import { FREIGHT_DATAVERSE_URL } from "@/lib/msal";
import { dvFetch, dvViaApi } from "@/lib/dvTransport";


const dataverseUrl = FREIGHT_DATAVERSE_URL.replace(/\/$/, "");

const COMMON_HEADERS: Record<string, string> = {
  Accept: "application/json",
  "OData-MaxVersion": "4.0",
  "OData-Version": "4.0",
  Prefer:
    'odata.include-annotations="OData.Community.Display.V1.FormattedValue"',
};

interface DataverseListBody<T> {
  value: T[];
  "@odata.count"?: number;
  "@odata.nextLink"?: string;
}

async function authedFetch(
  url: string,
  init: RequestInit = {},
  retryAfter401 = true,
  retryAfter429 = 3
): Promise<Response> {
  const token = dvViaApi() ? "" : await acquireDataverseToken();
  const headers = new Headers(init.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  for (const [k, v] of Object.entries(COMMON_HEADERS)) {
    if (!headers.has(k)) headers.set(k, v);
  }

  const res = await dvFetch(url, { ...init, headers });

  if (res.status === 401 && retryAfter401) {
    try {
      await refreshDataverseToken();
      return authedFetch(url, init, false, retryAfter429);
    } catch {
    }
  }

  if (res.status === 429 && retryAfter429 > 0) {
    const retryAfterHeader = res.headers.get("Retry-After");
    const waitMs = retryAfterHeader
      ? Number(retryAfterHeader) * 1000
      : (4 - retryAfter429) * 1000;
    await new Promise((r) => setTimeout(r, waitMs));
    return authedFetch(url, init, retryAfter401, retryAfter429 - 1);
  }

  return res;
}

async function readJson<T>(res: Response): Promise<T> {
  const text = await res.text();
  if (!text) return {} as T;
  try {
    return JSON.parse(text) as T;
  } catch (err) {
    throw new DataverseError(
      `JSON parse failed: ${err instanceof Error ? err.message : String(err)}`,
      res.status,
      text.slice(0, 500)
    );
  }
}

function extractDataverseError(body: unknown): string | undefined {
  if (!body || typeof body !== "object") return undefined;
  const obj = body as Record<string, unknown>;
  if (obj.error && typeof obj.error === "object") {
    const err = obj.error as Record<string, unknown>;
    const msg = err.message;
    if (typeof msg === "string" && msg.length > 0) return msg;
  }
  if (typeof obj.Message === "string") return obj.Message;
  if (typeof obj.ExceptionMessage === "string") return obj.ExceptionMessage;
  if (typeof obj.message === "string") return obj.message;
  return undefined;
}

class RealDataverseClient implements DataverseClient {
  async list<T>(
    entitySet: string,
    query?: ODataQuery
  ): Promise<DataverseListResponse<T>> {
    if (!dataverseUrl) {
      throw new DataverseError(
        "Freight Dataverse adresi tanımsız — VITE_FREIGHT_DATAVERSE_URL ayarlanmalı",
      );
    }
    const qs = odataQueryString(query);
    const url = `${dataverseUrl}/api/data/v9.2/${entitySet}${qs}`;

    const res = await authedFetch(url);
    if (!res.ok) {
      const body = await readJson<unknown>(res);
      const detail = extractDataverseError(body);
      throw new DataverseError(
        detail
          ? `${res.status} ${res.statusText} — ${detail}`
          : `Dataverse list failed: ${res.status} ${res.statusText}`,
        res.status,
        body
      );
    }

    const body = await readJson<DataverseListBody<T>>(res);
    return {
      value: body.value ?? [],
      totalCount: body["@odata.count"],
      nextLink: body["@odata.nextLink"],
    };
  }

  async listAll<T>(
    entitySet: string,
    query?: ODataQuery,
    onProgress?: (loaded: number) => void
  ): Promise<DataverseListResponse<T>> {
    if (!dataverseUrl) {
      throw new DataverseError(
        "Freight Dataverse adresi tanımsız — VITE_FREIGHT_DATAVERSE_URL ayarlanmalı",
      );
    }

    const first = await this.list<T>(entitySet, query);
    const all: T[] = [...first.value];
    onProgress?.(all.length);

    const topCap =
      typeof query?.$top === "number" && query.$top > 0 ? query.$top : null;
    if (topCap != null && all.length >= topCap) {
      return { value: all.slice(0, topCap), totalCount: first.totalCount };
    }

    let nextLink = first.nextLink;
    while (nextLink) {
      const res = await authedFetch(nextLink);
      if (!res.ok) {
        const body = await readJson<unknown>(res);
        const detail = extractDataverseError(body);
        throw new DataverseError(
          detail
            ? `${res.status} ${res.statusText} — ${detail}`
            : `Dataverse listAll page failed: ${res.status} ${res.statusText}`,
          res.status,
          body
        );
      }
      const body = await readJson<DataverseListBody<T>>(res);
      all.push(...(body.value ?? []));
      onProgress?.(all.length);
      if (topCap != null && all.length >= topCap) {
        return { value: all.slice(0, topCap), totalCount: first.totalCount };
      }
      nextLink = body["@odata.nextLink"];
    }

    return {
      value: all,
      totalCount: first.totalCount,
    };
  }

  async get<T>(
    entitySet: string,
    id: string,
    query?: ODataQuery
  ): Promise<T> {
    if (!dataverseUrl) {
      throw new DataverseError(
        "Freight Dataverse adresi tanımsız — VITE_FREIGHT_DATAVERSE_URL ayarlanmalı",
      );
    }
    const qs = odataQueryString(query);
    const url = `${dataverseUrl}/api/data/v9.2/${entitySet}(${id})${qs}`;

    const res = await authedFetch(url);
    if (res.status === 404) {
      throw new DataverseNotFoundError(entitySet, id);
    }
    if (!res.ok) {
      const body = await readJson<unknown>(res);
      throw new DataverseError(
        `Dataverse get failed: ${res.status} ${res.statusText}`,
        res.status,
        body
      );
    }
    return readJson<T>(res);
  }
}

export const realDataverseClient: DataverseClient = new RealDataverseClient();
