import { beforeEach, describe, expect, it } from "vitest";

import {
  calculateRatingSummary,
  createReview,
  deleteReview,
  getBookDetails,
  listBooks,
  resetDatabase,
  updateReview,
} from "../mocks/db";
import type { ReviewInput } from "../mocks/types";

const reviewInput: ReviewInput = {
  author: "Casey",
  title: "A new perspective",
  body: "This mock review verifies the complete CRUD lifecycle.",
  rating: 4,
};

beforeEach(() => {
  resetDatabase();
});

describe("mock database", () => {
  it("calculates rating averages and distribution", () => {
    const details = getBookDetails("the-left-hand-of-darkness");
    expect(details?.ratingSummary).toEqual({
      average: 4.5,
      count: 2,
      distribution: { 1: 0, 2: 0, 3: 0, 4: 1, 5: 1 },
    });
    expect(calculateRatingSummary([])).toEqual({
      average: 0,
      count: 0,
      distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
    });
  });

  it("searches title, author, and description case-insensitively", () => {
    expect(listBooks({ q: "LE GUIN", sort: "relevance" }).total).toBe(2);
    expect(listBooks({ q: "anarchist moon", sort: "relevance" }).items[0]?.slug).toBe(
      "the-dispossessed",
    );
  });

  it("prioritizes exact and prefix title matches for relevance", () => {
    expect(listBooks({ q: "kindred", sort: "relevance" }).items[0]?.slug).toBe("kindred");
    expect(listBooks({ q: "the", sort: "relevance" }).items[0]?.title).toMatch(/^The /);
  });

  it("filters by genre and minimum rating", () => {
    expect(listBooks({ genre: "Fantasy", sort: "title" }).items).toHaveLength(1);
    expect(
      listBooks({ minRating: 4.5, sort: "rating" }).items.every(
        (book) => book.averageRating >= 4.5,
      ),
    ).toBe(true);
  });

  it("sorts by title, rating, and publication year", () => {
    expect(listBooks({ sort: "title" }).items[0]?.title).toBe("Braiding Sweetgrass");
    expect(listBooks({ sort: "rating" }).items[0]?.averageRating).toBe(5);
    expect(listBooks({ sort: "newest" }).items[0]?.publishedYear).toBe(2018);
  });

  it("creates, updates, and deletes a review", () => {
    const created = createReview("kindred", reviewInput);
    expect(created).not.toBeNull();
    expect(getBookDetails("kindred")?.reviews[0]?.id).toBe(created?.id);

    const updated = updateReview(created!.id, {
      ...reviewInput,
      title: "Updated perspective",
      rating: 5,
    });
    expect(updated?.title).toBe("Updated perspective");
    expect(updated?.rating).toBe(5);

    expect(deleteReview(created!.id)).toBe(true);
    expect(deleteReview(created!.id)).toBe(false);
  });

  it("returns null for missing books and reviews", () => {
    expect(createReview("missing", reviewInput)).toBeNull();
    expect(updateReview("missing", reviewInput)).toBeNull();
    expect(getBookDetails("missing")).toBeNull();
  });
});
