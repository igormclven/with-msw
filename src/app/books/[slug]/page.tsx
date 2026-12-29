import type { Metadata } from "next";

import { BookDetail } from "@/components/book-detail";

type BookPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: BookPageProps): Promise<Metadata> {
  const { slug } = await params;
  const title = slug
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
  return { title };
}

export default async function BookPage({ params }: BookPageProps) {
  const { slug } = await params;
  return <BookDetail slug={slug} />;
}
