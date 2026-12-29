import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createSeedDatabase } from "../mocks/seed";
import { toBookSummary } from "../src/lib/ratings";
import { BookCard } from "../src/components/book-card";
import { Catalog } from "../src/components/catalog";
import { Playground } from "../src/components/playground";
import { ReviewForm } from "../src/components/review-form";

const appMock = vi.hoisted(() => ({
  useApp: vi.fn(),
}));

vi.mock("@/app/app-provider", () => ({
  useApp: appMock.useApp,
}));

const seed = createSeedDatabase();
const summaries = seed.books.map((book) => toBookSummary(book, seed.reviews));

beforeEach(() => {
  appMock.useApp.mockReset();
});

describe("catalog components", () => {
  it("renders the initial shelf and searches through the mock API", async () => {
    const user = userEvent.setup();
    const searchBooks = vi.fn().mockResolvedValue([summaries[2]]);
    appMock.useApp.mockReturnValue({
      ready: true,
      books: seed.books,
      reviews: seed.reviews,
      favorites: [],
      searchBooks,
      toggleFavorite: vi.fn(),
    });

    render(<Catalog />);
    expect(screen.getByText("The Left Hand of Darkness")).toBeInTheDocument();

    await user.type(screen.getByLabelText("Search the shelf"), "kindred");
    await waitFor(() =>
      expect(searchBooks).toHaveBeenCalledWith(expect.objectContaining({ q: "kindred" })),
    );
    expect(await screen.findByText("Kindred")).toBeInTheDocument();
  });

  it("shows the empty state when no books match", async () => {
    const user = userEvent.setup();
    appMock.useApp.mockReturnValue({
      ready: true,
      books: seed.books,
      reviews: seed.reviews,
      favorites: [],
      searchBooks: vi.fn().mockResolvedValue([]),
      toggleFavorite: vi.fn(),
    });

    render(<Catalog />);
    await user.type(screen.getByLabelText("Search the shelf"), "no match");
    expect(await screen.findByText("No books match those filters.")).toBeInTheDocument();
  });

  it("toggles a book favorite", async () => {
    const user = userEvent.setup();
    const toggleFavorite = vi.fn();
    appMock.useApp.mockReturnValue({
      ready: true,
      favorites: [],
      toggleFavorite,
    });

    render(<BookCard book={summaries[0]!} />);
    await user.click(screen.getByRole("button", { name: /Add The Left Hand of Darkness/ }));
    expect(toggleFavorite).toHaveBeenCalledWith("book-left-hand");
  });
});

describe("review form", () => {
  it("validates required fields before submitting", async () => {
    const user = userEvent.setup();
    const createReview = vi.fn();
    appMock.useApp.mockReturnValue({
      ready: true,
      createReview,
      updateReview: vi.fn(),
    });

    render(<ReviewForm slug="kindred" onSaved={vi.fn()} />);
    await user.click(screen.getByRole("button", { name: "Publish review" }));

    expect(createReview).not.toHaveBeenCalled();
    expect(screen.getAllByText(/Too small/i)).toHaveLength(3);
  });

  it("submits a valid review", async () => {
    const user = userEvent.setup();
    const createReview = vi.fn().mockResolvedValue({
      id: "new-review",
      author: "Casey",
      title: "Excellent",
      body: "A thoughtful and moving book.",
      rating: 5,
    });
    const onSaved = vi.fn();
    appMock.useApp.mockReturnValue({
      ready: true,
      createReview,
      updateReview: vi.fn(),
    });

    render(<ReviewForm slug="kindred" onSaved={onSaved} />);
    await user.type(screen.getByLabelText("Your name"), "Casey");
    await user.type(screen.getByLabelText("Review title"), "Excellent");
    await user.type(screen.getByLabelText("Review"), "A thoughtful and moving book.");
    await user.click(screen.getByRole("button", { name: "Publish review" }));

    await waitFor(() =>
      expect(createReview).toHaveBeenCalledWith("kindred", {
        author: "Casey",
        title: "Excellent",
        body: "A thoughtful and moving book.",
        rating: 5,
      }),
    );
    expect(onSaved).toHaveBeenCalledOnce();
  });
});

describe("playground", () => {
  it("applies mock behavior settings", async () => {
    const user = userEvent.setup();
    const updateConfig = vi.fn().mockResolvedValue({
      latencyMs: 1200,
      failureMode: "server",
    });
    const refreshRequests = vi.fn().mockResolvedValue([]);
    appMock.useApp.mockReturnValue({
      config: { latencyMs: 350, failureMode: "none" },
      ready: true,
      error: null,
      updateConfig,
      refreshRequests,
      resetMocks: vi.fn(),
    });

    render(<Playground />);
    fireEvent.change(screen.getByLabelText(/Artificial latency/), {
      target: { value: "1200" },
    });
    await user.selectOptions(screen.getByLabelText("Failure mode"), "server");
    await user.click(screen.getByRole("button", { name: "Apply behavior" }));

    await waitFor(() =>
      expect(updateConfig).toHaveBeenCalledWith({
        latencyMs: 1200,
        failureMode: "server",
      }),
    );
  });
});
