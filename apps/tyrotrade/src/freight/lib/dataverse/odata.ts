
export interface ODataQuery {
  $filter?: string;
  $select?: string;
  $expand?: string;
  $orderby?: string;
  $top?: number;
  $skip?: number;
  $count?: boolean;
  $apply?: string;
}

class ODataBuilder {
  private q: ODataQuery = {};

  filter(expr: string): this {
    this.q.$filter = this.q.$filter
      ? `(${this.q.$filter}) and (${expr})`
      : expr;
    return this;
  }

  select(...fields: string[]): this {
    this.q.$select = fields.join(",");
    return this;
  }

  expand(expr: string): this {
    this.q.$expand = expr;
    return this;
  }

  orderby(expr: string): this {
    this.q.$orderby = expr;
    return this;
  }

  top(n: number): this {
    this.q.$top = n;
    return this;
  }

  skip(n: number): this {
    this.q.$skip = n;
    return this;
  }

  count(enable = true): this {
    this.q.$count = enable;
    return this;
  }

  build(): ODataQuery {
    return { ...this.q };
  }

  toQueryString(): string {
    const parts: string[] = [];
    for (const [k, v] of Object.entries(this.q)) {
      if (v === undefined || v === null || v === "") continue;
      parts.push(`${k}=${encodeURIComponent(String(v))}`);
    }
    return parts.length > 0 ? `?${parts.join("&")}` : "";
  }
}

export const OData = {
  filter: (expr: string) => new ODataBuilder().filter(expr),
  select: (...fields: string[]) => new ODataBuilder().select(...fields),
  expand: (expr: string) => new ODataBuilder().expand(expr),
  orderby: (expr: string) => new ODataBuilder().orderby(expr),
  top: (n: number) => new ODataBuilder().top(n),
  skip: (n: number) => new ODataBuilder().skip(n),
  count: () => new ODataBuilder().count(),
  empty: () => new ODataBuilder(),
};

export function odataQueryString(q?: ODataQuery): string {
  if (!q) return "";
  const parts: string[] = [];
  for (const [k, v] of Object.entries(q)) {
    if (v === undefined || v === null || v === "") continue;
    parts.push(`${k}=${encodeURIComponent(String(v))}`);
  }
  return parts.length > 0 ? `?${parts.join("&")}` : "";
}
