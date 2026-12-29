import { describe, expect, it } from "vitest";

import { bookQuerySchema, mockConfigSchema, reviewInputSchema } from "../mocks/validation";

describe("validation schemas", () => {
  it("accepts a valid review", () => {
    expect(
      reviewInputSchema.safeParse({
        author: "Casey",
        title: "A new perspective",
        body: "This mock review verifies the complete CRUD lifecycle.",
        rating: 4,
      }).success,
    ).toBe(true);
  });

  it("rejects invalid review fields", () => {
    expect(
      reviewInputSchema.safeParse({
        author: "A",
        title: "Hi",
        body: "Short",
        rating: 6,
      }).success,
    ).toBe(false);
  });

  it("coerces and validates book query parameters", () => {
    expect(bookQuerySchema.parse({ minRating: "4.5", sort: "rating" })).toMatchObject({
      minRating: 4.5,
      sort: "rating",
    });
    expect(bookQuerySchema.safeParse({ minRating: "9" }).success).toBe(false);
  });

  it("requires at least one mock configuration field", () => {
    expect(mockConfigSchema.safeParse({}).success).toBe(false);
    expect(mockConfigSchema.safeParse({ latencyMs: 500, failureMode: "server" }).success).toBe(
      true,
    );
    expect(mockConfigSchema.safeParse({ latencyMs: 5000 }).success).toBe(false);
  });
});
