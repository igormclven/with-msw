"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import type {
  Book,
  BookQuery,
  BookSummary,
  MockConfig,
  RequestLogEntry,
  Review,
  ReviewInput,
} from "../../mocks/types";
import { api } from "@/lib/api";
import { loadFavorites, saveFavorites } from "@/lib/favorites";

import { useMsw } from "./msw-provider";

type AppContextValue = {
  ready: boolean;
  error: string | null;
  books: Book[];
  reviews: Review[];
  config: MockConfig;
  favorites: string[];
  searchBooks: (query?: Partial<BookQuery>) => Promise<BookSummary[]>;
  createReview: (slug: string, input: ReviewInput) => Promise<Review>;
  updateReview: (id: string, input: ReviewInput) => Promise<Review>;
  deleteReview: (id: string) => Promise<void>;
  toggleFavorite: (id: string) => void;
  updateConfig: (patch: Partial<MockConfig>) => Promise<MockConfig>;
  refreshRequests: () => Promise<RequestLogEntry[]>;
  resetMocks: () => Promise<void>;
};

const AppContext = createContext<AppContextValue | null>(null);

type AppProviderProps = {
  initialData: {
    books: Book[];
    reviews: Review[];
    config: MockConfig;
  } | null;
  initialError: string | null;
  children: ReactNode;
};

export function AppProvider({ initialData, initialError, children }: AppProviderProps) {
  const msw = useMsw();
  const [books, setBooks] = useState(initialData?.books ?? []);
  const [reviews, setReviews] = useState(initialData?.reviews ?? []);
  const [config, setConfig] = useState<MockConfig>(
    initialData?.config ?? { latencyMs: 350, failureMode: "none" },
  );
  const [favorites, setFavorites] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (active) setFavorites(loadFavorites());
    });
    return () => {
      active = false;
    };
  }, []);

  const ready = Boolean(initialData) && msw.ready && !msw.error;
  const error = initialError ?? msw.error;

  const ensureReady = useCallback(() => {
    if (!ready) throw new Error("MSW is not ready yet");
  }, [ready]);

  const searchBooks = useCallback(
    async (query: Partial<BookQuery> = {}) => {
      ensureReady();
      const response = await api.books(query);
      return response.items;
    },
    [ensureReady],
  );

  const createReview = useCallback(
    async (slug: string, input: ReviewInput) => {
      ensureReady();
      const { review } = await api.createReview(slug, input);
      setReviews((current) => [review, ...current]);
      return review;
    },
    [ensureReady],
  );

  const updateReview = useCallback(
    async (id: string, input: ReviewInput) => {
      ensureReady();
      const { review } = await api.updateReview(id, input);
      setReviews((current) =>
        current.map((candidate) => (candidate.id === review.id ? review : candidate)),
      );
      return review;
    },
    [ensureReady],
  );

  const deleteReview = useCallback(
    async (id: string) => {
      ensureReady();
      await api.deleteReview(id);
      setReviews((current) => current.filter((review) => review.id !== id));
    },
    [ensureReady],
  );

  const toggleFavorite = useCallback((id: string) => {
    setFavorites((current) => {
      const next = current.includes(id)
        ? current.filter((favorite) => favorite !== id)
        : [...current, id];
      saveFavorites(next);
      return next;
    });
  }, []);

  const updateConfig = useCallback(
    async (patch: Partial<MockConfig>) => {
      ensureReady();
      const next = await api.updateConfig(patch);
      setConfig(next);
      return next;
    },
    [ensureReady],
  );

  const refreshRequests = useCallback(async () => {
    ensureReady();
    const response = await api.requests();
    return response.items;
  }, [ensureReady]);

  const resetMocks = useCallback(async () => {
    ensureReady();
    await api.reset();
    const bootstrap = await api.bootstrap();
    setBooks(bootstrap.books);
    setReviews(bootstrap.reviews);
    setConfig(bootstrap.config);
  }, [ensureReady]);

  const value = useMemo<AppContextValue>(
    () => ({
      ready,
      error,
      books,
      reviews,
      config,
      favorites,
      searchBooks,
      createReview,
      updateReview,
      deleteReview,
      toggleFavorite,
      updateConfig,
      refreshRequests,
      resetMocks,
    }),
    [
      ready,
      error,
      books,
      reviews,
      config,
      favorites,
      searchBooks,
      createReview,
      updateReview,
      deleteReview,
      toggleFavorite,
      updateConfig,
      refreshRequests,
      resetMocks,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error("useApp must be used within AppProvider");
  return context;
}
