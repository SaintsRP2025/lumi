/**
 * Pagination utilities
 */

import type { PaginatedResponse } from '../types/index.js';

/**
 * Pagination parameters
 */
export interface PaginationParams {
  page: number;
  limit: number;
  offset?: number;
}

/**
 * Pagination metadata
 */
export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  pages: number;
  hasNext: boolean;
  hasPrev: boolean;
  nextPage?: number;
  prevPage?: number;
}

/**
 * Calculate pagination metadata
 */
export function calculatePagination(
  page: number,
  limit: number,
  total: number
): PaginationMeta {
  const pages = Math.ceil(total / limit);
  const hasNext = page < pages;
  const hasPrev = page > 1;

  return {
    page,
    limit,
    total,
    pages,
    hasNext,
    hasPrev,
    nextPage: hasNext ? page + 1 : undefined,
    prevPage: hasPrev ? page - 1 : undefined,
  };
}

/**
 * Get pagination offset
 */
export function getPaginationOffset(page: number, limit: number): number {
  return (page - 1) * limit;
}

/**
 * Validate pagination parameters
 */
export function validatePagination(
  page: number,
  limit: number,
  maxLimit = 100
): { page: number; limit: number } {
  const validPage = Math.max(1, Math.floor(page));
  const validLimit = Math.max(1, Math.min(maxLimit, Math.floor(limit)));

  return { page: validPage, limit: validLimit };
}

/**
 * Create paginated response
 */
export function createPaginatedResponse<T>(
  data: T[],
  page: number,
  limit: number,
  total: number
): PaginatedResponse<T> {
  const meta = calculatePagination(page, limit, total);

  return {
    success: true,
    data,
    meta: {
      pagination: meta,
      timestamp: new Date().toISOString(),
    },
  };
}

/**
 * Paginate array in memory
 */
export function paginateArray<T>(
  items: T[],
  page: number,
  limit: number
): { data: T[]; meta: PaginationMeta } {
  const { page: validPage, limit: validLimit } = validatePagination(page, limit);
  const offset = getPaginationOffset(validPage, validLimit);
  const data = items.slice(offset, offset + validLimit);
  const meta = calculatePagination(validPage, validLimit, items.length);

  return { data, meta };
}

/**
 * Create pagination URLs helper
 */
export function createPaginationUrls(
  baseUrl: string,
  meta: PaginationMeta,
  queryParams: Record<string, string | number> = {}
): {
  first?: string;
  prev?: string;
  next?: string;
  last?: string;
} {
  const createUrl = (page: number) => {
    const params = new URLSearchParams();
    
    // Add existing query params
    Object.entries(queryParams).forEach(([key, value]) => {
      if (key !== 'page') {
        params.append(key, String(value));
      }
    });
    
    params.append('page', String(page));
    params.append('limit', String(meta.limit));
    
    return `${baseUrl}?${params.toString()}`;
  };

  const urls: Record<string, string> = {};

  if (meta.page > 1) {
    urls.first = createUrl(1);
  }

  if (meta.hasPrev && meta.prevPage) {
    urls.prev = createUrl(meta.prevPage);
  }

  if (meta.hasNext && meta.nextPage) {
    urls.next = createUrl(meta.nextPage);
  }

  if (meta.page < meta.pages) {
    urls.last = createUrl(meta.pages);
  }

  return urls;
}

/**
 * Generate page numbers for pagination UI
 */
export function generatePageNumbers(
  currentPage: number,
  totalPages: number,
  maxVisible = 5
): number[] {
  if (totalPages <= maxVisible) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const pages: number[] = [];
  const halfVisible = Math.floor(maxVisible / 2);

  let start = Math.max(1, currentPage - halfVisible);
  let end = Math.min(totalPages, start + maxVisible - 1);

  // Adjust start if we're near the end
  if (end - start + 1 < maxVisible) {
    start = Math.max(1, end - maxVisible + 1);
  }

  for (let i = start; i <= end; i++) {
    pages.push(i);
  }

  return pages;
}

/**
 * Cursor-based pagination helper
 */
export interface CursorPagination<T = string> {
  cursor?: T;
  limit: number;
}

/**
 * Cursor pagination metadata
 */
export interface CursorMeta<T = string> {
  hasNext: boolean;
  hasPrev: boolean;
  nextCursor?: T;
  prevCursor?: T;
  limit: number;
}

/**
 * Create cursor-based paginated response
 */
export function createCursorPaginatedResponse<T, C = string>(
  data: T[],
  getCursor: (item: T) => C,
  limit: number,
  hasMore = false
): {
  data: T[];
  meta: CursorMeta<C>;
} {
  const hasNext = data.length === limit && hasMore;
  const nextCursor = hasNext && data.length > 0 ? getCursor(data[data.length - 1]) : undefined;
  const prevCursor = data.length > 0 ? getCursor(data[0]) : undefined;

  return {
    data: hasNext ? data.slice(0, -1) : data, // Remove last item if we have more
    meta: {
      hasNext,
      hasPrev: false, // This would need to be determined by the calling code
      nextCursor,
      prevCursor,
      limit,
    },
  };
}

/**
 * Database pagination helpers for Prisma
 */
export interface PrismaOffsetPagination {
  skip: number;
  take: number;
}

/**
 * Convert page-based pagination to Prisma offset pagination
 */
export function toPrismaOffsetPagination(
  page: number,
  limit: number
): PrismaOffsetPagination {
  const { page: validPage, limit: validLimit } = validatePagination(page, limit);
  
  return {
    skip: getPaginationOffset(validPage, validLimit),
    take: validLimit,
  };
}

/**
 * Prisma cursor pagination
 */
export interface PrismaCursorPagination<T = string> {
  cursor?: { id: T };
  take: number;
  skip?: number;
}

/**
 * Convert cursor pagination to Prisma cursor pagination
 */
export function toPrismaCursorPagination<T = string>(
  cursor: T | undefined,
  limit: number
): PrismaCursorPagination<T> {
  const validLimit = Math.max(1, Math.min(100, Math.floor(limit)));
  
  return {
    cursor: cursor ? { id: cursor } : undefined,
    take: validLimit,
    skip: cursor ? 1 : undefined, // Skip the cursor item itself
  };
}

/**
 * Search pagination with sorting
 */
export interface SearchPagination {
  page: number;
  limit: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  search?: string;
}

/**
 * Validate search pagination parameters
 */
export function validateSearchPagination(
  params: Partial<SearchPagination>,
  allowedSortFields: string[] = []
): SearchPagination {
  const { page: validPage, limit: validLimit } = validatePagination(
    params.page || 1,
    params.limit || 10
  );

  const sortBy = params.sortBy && allowedSortFields.includes(params.sortBy) 
    ? params.sortBy 
    : allowedSortFields[0];

  const sortOrder = params.sortOrder === 'desc' ? 'desc' : 'asc';

  return {
    page: validPage,
    limit: validLimit,
    sortBy,
    sortOrder,
    search: params.search?.trim() || undefined,
  };
}

/**
 * Create pagination summary text
 */
export function createPaginationSummary(meta: PaginationMeta): string {
  const start = (meta.page - 1) * meta.limit + 1;
  const end = Math.min(meta.page * meta.limit, meta.total);

  if (meta.total === 0) {
    return 'No items found';
  }

  if (meta.total === 1) {
    return 'Showing 1 item';
  }

  return `Showing ${start}-${end} of ${meta.total} items`;
}
