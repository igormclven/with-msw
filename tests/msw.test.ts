// @vitest-environment node

import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { resetDatabase } from "../mocks/db";
import { handlers } from "../mocks/handlers";
import { resetMockRuntime, updateMockConfig } from "../mocks/runtime";

const baseUrl = "https://mock.api";
const server = setupServer(...handlers);

beforeAll(() => {
  server.listen({ onUnhandledFrame: "error" });
});

beforeEach(() => {
  resetDatabase();
  resetMockRuntime();
  updateMockConfig({ latencyMs: 0 });
});

afterEach(() => {
  server.resetHandlers();
});

afterAll(() => {
  server.close();
});

describe("MSW handlers", () => {
  it("serves the SSR bootstrap payload", async () => {
    const response = await fetch(`${baseUrl}/api/bootstrap`);
    const body = (await response.json()) as {
      books: unknown[];
      reviews: unknown[];
      config: unknown;
    };

    expect(response.status).toBe(200);
    expect(body.books).toHaveLength(6);
    expect(body.reviews).toHaveLength(5);
    expect(body.config).toEqual({ latencyMs: 0, failureMode: "none" });
  });

  it("filters and sorts the catalog", async () => {
    const response = await fetch(`${baseUrl}/api/books?q=le%20guin&sort=title`);
    const body = (await response.json()) as {
      items: Array<{ title: string }>;
      total: number;
    };

    expect(body.total).toBe(2);
    expect(body.items.map((book) => book.title)).toEqual([
      "The Dispossessed",
      "The Left Hand of Darkness",
    ]);
  });

  it("creates, updates, and deletes a review through HTTP", async () => {
    const input = {
      author: "Casey",
      title: "A new perspective",
      body: "This mock review verifies the complete CRUD lifecycle.",
      rating: 4,
    };

    const createdResponse = await fetch(`${baseUrl}/api/books/kindred/reviews`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    const created = (await createdResponse.json()) as {
      review: { id: string; title: string };
    };

    expect(createdResponse.status).toBe(201);
    expect(created.review.title).toBe(input.title);

    const updatedResponse = await fetch(`${baseUrl}/api/reviews/${created.review.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...input, title: "Updated perspective", rating: 5 }),
    });
    expect(updatedResponse.status).toBe(200);

    const deletedResponse = await fetch(`${baseUrl}/api/reviews/${created.review.id}`, {
      method: "DELETE",
    });
    expect(deletedResponse.status).toBe(204);
  });

  it("returns validation and not-found errors", async () => {
    const invalid = await fetch(`${baseUrl}/api/books/kindred/reviews`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ author: "A", title: "Hi", body: "Short", rating: 9 }),
    });
    expect(invalid.status).toBe(400);

    const missing = await fetch(`${baseUrl}/api/books/missing`);
    expect(missing.status).toBe(404);
  });

  it("simulates server and network failures without blocking recovery", async () => {
    await fetch(`${baseUrl}/api/mocks/config`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ failureMode: "server" }),
    });
    const failed = await fetch(`${baseUrl}/api/books`);
    expect(failed.status).toBe(500);

    await fetch(`${baseUrl}/api/mocks/config`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ failureMode: "network" }),
    });
    await expect(fetch(`${baseUrl}/api/books`)).rejects.toThrow();

    const recovered = await fetch(`${baseUrl}/api/mocks/config`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ failureMode: "none" }),
    });
    expect(recovered.status).toBe(200);
  });

  it("resets data, behavior, and request history", async () => {
    await fetch(`${baseUrl}/api/mocks/config`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ latencyMs: 800, failureMode: "server" }),
    });
    await fetch(`${baseUrl}/api/mocks/reset`, { method: "POST" });

    const bootstrap = (await fetch(`${baseUrl}/api/bootstrap`).then((response) =>
      response.json(),
    )) as { config: { latencyMs: number; failureMode: string } };
    expect(bootstrap.config).toEqual({ latencyMs: 350, failureMode: "none" });

    const log = (await fetch(`${baseUrl}/api/mocks/requests`).then((response) =>
      response.json(),
    )) as { items: unknown[] };
    expect(log.items).toHaveLength(1);
  });
});
