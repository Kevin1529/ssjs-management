interface PaginationOptions {
  defaultLimit?: number;
  maxLimit?: number;
}

export interface Pagination {
  page: number;
  limit: number;
  skip: number;
}

const toPositiveInt = (value: unknown, fallback: number) => {
  const parsed = Math.floor(Number(value));
  return Number.isFinite(parsed) && parsed >= 1 ? parsed : fallback;
};

/** Reads `page` and `limit` from a query object with safe bounds. */
export function parsePagination(
  query: Record<string, unknown>,
  { defaultLimit = 10, maxLimit = 100 }: PaginationOptions = {},
): Pagination {
  const page = toPositiveInt(query.page, 1);
  const limit = Math.min(maxLimit, toPositiveInt(query.limit, defaultLimit));

  return { page, limit, skip: (page - 1) * limit };
}
