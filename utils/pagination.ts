export const DEFAULT_PER_PAGE = 50;
export const MAX_PER_PAGE = 200;

export type Pagination = {
  page: number;
  perPage: number;
  from: number;
  to: number;
};

function positiveInt(value: string | null, fallback: number): number {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

/** Baca `?page=&per_page=` (alias lama `limit`) dan clamp ke batas aman. */
export function parsePagination(
  searchParams: URLSearchParams,
  options: { defaultPerPage?: number; maxPerPage?: number } = {},
): Pagination {
  const maxPerPage = options.maxPerPage ?? MAX_PER_PAGE;
  const defaultPerPage = Math.min(options.defaultPerPage ?? DEFAULT_PER_PAGE, maxPerPage);
  const perPage = Math.min(positiveInt(searchParams.get("per_page") ?? searchParams.get("limit"), defaultPerPage), maxPerPage);
  const page = positiveInt(searchParams.get("page"), 1);
  const from = (page - 1) * perPage;
  return { page, perPage, from, to: from + perPage - 1 };
}

export function paginationHeaders(total: number, page: number, perPage: number): Record<string, string> {
  return {
    "X-Total-Count": String(total),
    "X-Page": String(page),
    "X-Per-Page": String(perPage),
    "X-Total-Pages": String(Math.max(1, Math.ceil(total / perPage))),
  };
}
