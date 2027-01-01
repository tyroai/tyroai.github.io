import type { ODataQuery } from "./odata";

export interface DataverseClient {
  list<T>(
    entitySet: string,
    query?: ODataQuery
  ): Promise<DataverseListResponse<T>>;

  listAll<T>(
    entitySet: string,
    query?: ODataQuery,
    onProgress?: (loaded: number) => void
  ): Promise<DataverseListResponse<T>>;

  get<T>(entitySet: string, id: string, query?: ODataQuery): Promise<T>;
}

export interface DataverseListResponse<T> {
  value: T[];
  totalCount?: number;
  nextLink?: string;
}


export class DataverseError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
    public readonly response?: unknown
  ) {
    super(message);
    this.name = "DataverseError";
  }
}

export class DataverseNotFoundError extends DataverseError {
  constructor(entitySet: string, id: string) {
    super(`${entitySet}/${id} bulunamadı`, 404);
    this.name = "DataverseNotFoundError";
  }
}
