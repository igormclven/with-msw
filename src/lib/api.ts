import type {
  BookDetails,
  BooksResponse,
  BookQuery,
  BootstrapData,
  MockConfig,
  RequestLogEntry,
  Review,
  ReviewInput,
} from "../../mocks/types";

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;
    try {
      const body = (await response.json()) as { error?: unknown };
      if (typeof body.error === "string") message = body.error;
    } catch {
      // Keep the status-based message for non-JSON errors.
    }
    throw new ApiError(message, response.status);
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

function queryString(query: Partial<BookQuery>) {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.genre) params.set("genre", query.genre);
  if (query.minRating !== undefined) {
    params.set("minRating", String(query.minRating));
  }
  if (query.sort) params.set("sort", query.sort);
  return params.toString();
}

export const api = {
  bootstrap: () => request<BootstrapData>("/api/bootstrap"),
  books: (query: Partial<BookQuery> = {}) =>
    request<BooksResponse>(`/api/books?${queryString(query)}`),
  book: (slug: string) => request<BookDetails>(`/api/books/${encodeURIComponent(slug)}`),
  createReview: (slug: string, input: ReviewInput) =>
    request<{ review: Review }>(`/api/books/${encodeURIComponent(slug)}/reviews`, {
      method: "POST",
      body: JSON.stringify(input),
    }),
  updateReview: (id: string, input: ReviewInput) =>
    request<{ review: Review }>(`/api/reviews/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(input),
    }),
  deleteReview: (id: string) =>
    request<void>(`/api/reviews/${encodeURIComponent(id)}`, {
      method: "DELETE",
    }),
  getConfig: () => request<MockConfig>("/api/mocks/config"),
  updateConfig: (patch: Partial<MockConfig>) =>
    request<MockConfig>("/api/mocks/config", {
      method: "PATCH",
      body: JSON.stringify(patch),
    }),
  requests: () => request<{ items: RequestLogEntry[] }>("/api/mocks/requests"),
  reset: () => request<{ ok: true }>("/api/mocks/reset", { method: "POST" }),
};
