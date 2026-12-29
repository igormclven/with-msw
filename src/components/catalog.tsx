"use client";

import { useEffect, useMemo, useState } from "react";

import { useApp } from "@/app/app-provider";
import { toBookSummary } from "@/lib/ratings";
import type { BookSummary, SortOrder } from "../../mocks/types";

import { BookCard } from "./book-card";
import styles from "./catalog.module.css";

export function Catalog() {
  const { books, reviews, favorites, ready, searchBooks } = useApp();
  const [query, setQuery] = useState("");
  const [genre, setGenre] = useState("");
  const [minimumRating, setMinimumRating] = useState(0);
  const [sort, setSort] = useState<SortOrder>("relevance");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [items, setItems] = useState<BookSummary[]>(() =>
    books.map((book) => toBookSummary(book, reviews)),
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const genres = useMemo(
    () => Array.from(new Set(books.map((book) => book.genre))).sort(),
    [books],
  );

  useEffect(() => {
    if (!ready) return;
    let active = true;

    const timeout = setTimeout(() => {
      setLoading(true);
      setError(null);
      searchBooks({ q: query, genre, minRating: minimumRating, sort })
        .then((result) => {
          if (!active) return;
          setItems(favoritesOnly ? result.filter((book) => favorites.includes(book.id)) : result);
        })
        .catch((reason: unknown) => {
          if (!active) return;
          setError(reason instanceof Error ? reason.message : "Unable to load books");
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 220);

    return () => {
      active = false;
      clearTimeout(timeout);
    };
  }, [ready, query, genre, minimumRating, sort, favoritesOnly, favorites, searchBooks]);

  const resetFilters = () => {
    setQuery("");
    setGenre("");
    setMinimumRating(0);
    setSort("relevance");
    setFavoritesOnly(false);
  };

  return (
    <div className={styles.catalog}>
      <section className={styles.hero}>
        <div>
          <span className="eyebrow">The reading room</span>
          <h1>Find your next unforgettable book.</h1>
          <p>
            Browse a small, opinionated shelf, leave a review, and watch every request flow through
            MSW in real time.
          </p>
        </div>
        <div className={styles.heroNote}>
          <span aria-hidden="true">“</span>
          <p>
            A reader lives a thousand lives before he dies. The man who never reads lives only one.
          </p>
          <small>— George R. R. Martin</small>
        </div>
      </section>

      <section className={styles.filters} aria-label="Catalog filters">
        <label className={`field ${styles.searchField}`}>
          <span>Search the shelf</span>
          <input
            className="input"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Title, author, or description"
          />
        </label>
        <label className="field">
          <span>Genre</span>
          <select
            className="select"
            value={genre}
            onChange={(event) => setGenre(event.target.value)}
          >
            <option value="">All genres</option>
            {genres.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Minimum rating</span>
          <select
            className="select"
            value={minimumRating}
            onChange={(event) => setMinimumRating(Number(event.target.value))}
          >
            <option value={0}>Any rating</option>
            <option value={3}>3+ stars</option>
            <option value={4}>4+ stars</option>
            <option value={4.5}>4.5+ stars</option>
          </select>
        </label>
        <label className="field">
          <span>Sort by</span>
          <select
            className="select"
            value={sort}
            onChange={(event) => setSort(event.target.value as SortOrder)}
          >
            <option value="relevance">Relevance</option>
            <option value="title">Title A–Z</option>
            <option value="rating">Highest rated</option>
            <option value="newest">Newest published</option>
          </select>
        </label>
        <label className={styles.favoritesFilter}>
          <input
            type="checkbox"
            checked={favoritesOnly}
            onChange={(event) => setFavoritesOnly(event.target.checked)}
          />
          <span>Favorites only</span>
        </label>
      </section>

      <div className={styles.resultBar}>
        <p aria-live="polite">
          {loading ? "Searching the mock API…" : `${items.length} books on the shelf`}
        </p>
        <button
          type="button"
          className="button button--secondary button--small"
          onClick={resetFilters}
        >
          Clear filters
        </button>
      </div>

      {error ? (
        <div className="notice notice--error" role="alert">
          {error}
        </div>
      ) : null}

      {loading && items.length === 0 ? (
        <div className={styles.grid} aria-label="Loading books">
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className={styles.skeletonCard}>
              <div className="skeleton" style={{ aspectRatio: "8 / 11" }} />
              <div className="skeleton" style={{ height: 22, width: "82%" }} />
              <div className="skeleton" style={{ height: 14, width: "56%" }} />
            </div>
          ))}
        </div>
      ) : items.length > 0 ? (
        <div className={styles.grid}>
          {items.map((book) => (
            <BookCard key={book.id} book={book} />
          ))}
        </div>
      ) : (
        <div className={styles.empty}>
          <h2>No books match those filters.</h2>
          <p>Try a different search or clear the filters to see the whole shelf.</p>
          <button type="button" className="button button--accent" onClick={resetFilters}>
            Show all books
          </button>
        </div>
      )}
    </div>
  );
}
