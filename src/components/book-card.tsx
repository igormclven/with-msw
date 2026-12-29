"use client";

import Image from "next/image";
import Link from "next/link";

import { useApp } from "@/app/app-provider";
import { classNames, pluralize } from "@/lib/format";
import type { BookSummary } from "../../mocks/types";

import styles from "./book-card.module.css";

export function BookCard({ book }: { book: BookSummary }) {
  const { favorites, toggleFavorite, ready } = useApp();
  const favorite = favorites.includes(book.id);

  return (
    <article className={styles.card}>
      <div className={styles.coverWrap}>
        <Image
          src={book.coverUrl}
          alt={`Cover of ${book.title}`}
          width={240}
          height={330}
          unoptimized
          className={styles.cover}
        />
        <button
          type="button"
          className={classNames(styles.favorite, favorite && styles.favoriteActive)}
          aria-label={`${favorite ? "Remove" : "Add"} ${book.title} ${favorite ? "from" : "to"} favorites`}
          aria-pressed={favorite}
          disabled={!ready}
          onClick={() => toggleFavorite(book.id)}
        >
          <span aria-hidden="true">{favorite ? "★" : "☆"}</span>
        </button>
      </div>
      <div className={styles.body}>
        <span className={styles.genre}>{book.genre}</span>
        <h3>
          <Link href={`/books/${book.slug}`}>{book.title}</Link>
        </h3>
        <p className={styles.author}>{book.author}</p>
        <div className={styles.meta}>
          <span aria-label={`Average rating ${book.averageRating} out of 5`}>
            <span aria-hidden="true">★</span> {book.averageRating.toFixed(1)}
          </span>
          <span>
            {book.reviewCount} {pluralize(book.reviewCount, "review")}
          </span>
        </div>
      </div>
    </article>
  );
}
