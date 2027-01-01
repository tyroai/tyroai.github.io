import type { DataverseClient } from "./client"
import { realDataverseClient } from "./realClient"

export function getDataverseClient(): DataverseClient {
  return realDataverseClient
}

export function shouldUseMock(): boolean {
  return false
}

export { realDataverseClient }
export type { DataverseClient, DataverseListResponse } from "./client"
export { DataverseError, DataverseNotFoundError } from "./client"
export { OData, odataQueryString, type ODataQuery } from "./odata"
