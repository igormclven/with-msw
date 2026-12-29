import { http, HttpResponse } from "msw";
import { z } from "zod";

import {
  createReview,
  deleteReview,
  getBookDetails,
  getDatabaseSnapshot,
  listBooks,
  resetDatabase,
  updateReview,
} from "./db";
import {
  getMockConfig,
  getRequestLog,
  resetMockRuntime,
  updateMockConfig,
  withMockBehavior,
} from "./runtime";
import type { ReviewInput } from "./types";
import { bookQuerySchema, mockConfigSchema, reviewInputSchema } from "./validation";

const MOCK_API_ORIGIN = "https://mock.api";

function routes(path: string) {
  return [path, `${MOCK_API_ORIGIN}${path}`] as const;
}

function requestPath(request: Request) {
  const url = new URL(request.url);
  return `${url.pathname}${url.search}`;
}

function paramValue(value: unknown): string {
  if (typeof value === "string") return value;
  if (Array.isArray(value) && typeof value[0] === "string") return value[0];
  return "";
}

function invalidRequest(message: string) {
  return HttpResponse.json({ error: message }, { status: 400 });
}

function validationMessage(error: z.ZodError) {
  return error.issues.map((issue) => issue.message).join("; ");
}

async function readJson(request: Request) {
  try {
    return { data: (await request.json()) as unknown, error: null };
  } catch {
    return { data: null, error: invalidRequest("Invalid JSON body") };
  }
}

export const handlers = [
  ...routes("/api/bootstrap").map((path) =>
    http.get(path, () =>
      withMockBehavior("GET", "/api/bootstrap", () =>
        HttpResponse.json({
          ...getDatabaseSnapshot(),
          config: getMockConfig(),
        }),
      ),
    ),
  ),
  ...routes("/api/books").map((path) =>
    http.get(path, ({ request }) => {
      const url = new URL(request.url);
      const parsed = bookQuerySchema.safeParse({
        q: url.searchParams.get("q") ?? undefined,
        genre: url.searchParams.get("genre") ?? undefined,
        minRating: url.searchParams.get("minRating") ?? undefined,
        sort: url.searchParams.get("sort") ?? undefined,
      });

      if (!parsed.success) {
        return invalidRequest(validationMessage(parsed.error));
      }

      return withMockBehavior("GET", requestPath(request), () =>
        HttpResponse.json(listBooks(parsed.data)),
      );
    }),
  ),
  ...routes("/api/books/:slug").map((path) =>
    http.get(path, ({ params, request }) => {
      const slug = paramValue(params.slug);
      return withMockBehavior("GET", requestPath(request), () => {
        const details = getBookDetails(slug);
        if (!details) {
          return HttpResponse.json({ error: "Book not found" }, { status: 404 });
        }
        return HttpResponse.json(details);
      });
    }),
  ),
  ...routes("/api/books/:slug/reviews").map((path) =>
    http.post(path, async ({ params, request }) => {
      const slug = paramValue(params.slug);
      const { data, error } = await readJson(request);
      if (error) return error;

      const parsed = reviewInputSchema.safeParse(data);
      if (!parsed.success) {
        return invalidRequest(validationMessage(parsed.error));
      }

      return withMockBehavior("POST", requestPath(request), () => {
        const review = createReview(slug, parsed.data as ReviewInput);
        if (!review) {
          return HttpResponse.json({ error: "Book not found" }, { status: 404 });
        }
        return HttpResponse.json({ review }, { status: 201 });
      });
    }),
  ),
  ...routes("/api/reviews/:id").map((path) =>
    http.patch(path, async ({ params, request }) => {
      const id = paramValue(params.id);
      const { data, error } = await readJson(request);
      if (error) return error;

      const parsed = reviewInputSchema.safeParse(data);
      if (!parsed.success) {
        return invalidRequest(validationMessage(parsed.error));
      }

      return withMockBehavior("PATCH", requestPath(request), () => {
        const review = updateReview(id, parsed.data as ReviewInput);
        if (!review) {
          return HttpResponse.json({ error: "Review not found" }, { status: 404 });
        }
        return HttpResponse.json({ review });
      });
    }),
  ),
  ...routes("/api/reviews/:id").map((path) =>
    http.delete(path, ({ params, request }) => {
      const id = paramValue(params.id);
      return withMockBehavior("DELETE", requestPath(request), () => {
        if (!deleteReview(id)) {
          return HttpResponse.json({ error: "Review not found" }, { status: 404 });
        }
        return new HttpResponse(null, { status: 204 });
      });
    }),
  ),
  ...routes("/api/mocks/config").map((path) =>
    http.get(path, () => HttpResponse.json(getMockConfig())),
  ),
  ...routes("/api/mocks/config").map((path) =>
    http.patch(path, async ({ request }) => {
      const { data, error } = await readJson(request);
      if (error) return error;

      const parsed = mockConfigSchema.safeParse(data);
      if (!parsed.success) {
        return invalidRequest(validationMessage(parsed.error));
      }
      return HttpResponse.json(updateMockConfig(parsed.data));
    }),
  ),
  ...routes("/api/mocks/requests").map((path) =>
    http.get(path, () => HttpResponse.json({ items: getRequestLog() })),
  ),
  ...routes("/api/mocks/reset").map((path) =>
    http.post(path, () => {
      resetDatabase();
      resetMockRuntime();
      return HttpResponse.json({ ok: true });
    }),
  ),
];
