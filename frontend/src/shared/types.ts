export interface ApiResponse<T> {
  data: T;
}

export interface ApiError {
  message: string;
  code: string;
  statusCode: number;
}

// --- Pagination ---

export interface PaginationMeta {
  total: number;
  limit: number;
  offset: number;
  hasMore: boolean;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: PaginationMeta;
}

export interface PaginationParams {
  limit?: number;
  offset?: number;
  sortOrder?: "asc" | "desc";
}
