import { HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  getMockConfig,
  getRequestLog,
  resetMockRuntime,
  updateMockConfig,
  withMockBehavior,
} from "../mocks/runtime";

beforeEach(() => {
  resetMockRuntime();
  updateMockConfig({ latencyMs: 0 });
});

afterEach(() => {
  vi.useRealTimers();
  resetMockRuntime();
});

describe("mock runtime", () => {
  it("applies latency before resolving the handler", async () => {
    vi.useFakeTimers();
    updateMockConfig({ latencyMs: 50 });
    const handler = vi.fn(() => HttpResponse.json({ ok: true }));
    const pending = withMockBehavior("GET", "/api/books", handler);

    expect(handler).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(50);
    await expect(pending).resolves.toMatchObject({ status: 200 });
    expect(handler).toHaveBeenCalledOnce();
  });

  it("returns a simulated 500 response and records it", async () => {
    updateMockConfig({ failureMode: "server" });
    const response = await withMockBehavior("GET", "/api/books", () =>
      HttpResponse.json({ ok: true }),
    );

    expect(response.status).toBe(500);
    expect(getRequestLog()[0]).toMatchObject({
      method: "GET",
      path: "/api/books",
      status: 500,
    });
  });

  it("returns a network error response", async () => {
    updateMockConfig({ failureMode: "network" });
    const response = await withMockBehavior("GET", "/api/books", () =>
      HttpResponse.json({ ok: true }),
    );

    expect(response.status).toBe(0);
    expect(getRequestLog()[0]?.status).toBe(0);
  });

  it("keeps only the 50 most recent requests", async () => {
    for (let index = 0; index < 55; index += 1) {
      await withMockBehavior("GET", `/api/books/${index}`, () => HttpResponse.json({ ok: true }));
    }
    expect(getRequestLog()).toHaveLength(50);
    expect(getRequestLog()[0]?.path).toBe("/api/books/54");
  });

  it("restores default configuration", () => {
    updateMockConfig({ latencyMs: 900, failureMode: "server" });
    resetMockRuntime();
    expect(getMockConfig()).toEqual({ latencyMs: 350, failureMode: "none" });
    expect(getRequestLog()).toEqual([]);
  });
});
