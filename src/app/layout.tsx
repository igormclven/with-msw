import type { Metadata } from "next";
import type { ReactNode } from "react";

import { AppProvider } from "./app-provider";
import { MswProvider } from "./msw-provider";
import { AppShell } from "@/components/app-shell";
import { ConfigurationScreen } from "@/components/configuration-screen";
import { loadBootstrap } from "@/lib/bootstrap";

import "./globals.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    default: "Shelf — an MSW 3 reading room",
    template: "%s · Shelf",
  },
  description:
    "A Next.js 16 and MSW 3 demo with a searchable book catalog, reviews, and a live mocking playground.",
};

type RootLayoutProps = {
  children: ReactNode;
};

export default async function RootLayout({ children }: RootLayoutProps) {
  const { data, error } = await loadBootstrap();

  return (
    <html lang="en">
      <body>
        {data ? (
          <MswProvider>
            <AppProvider initialData={data} initialError={error}>
              <AppShell>{children}</AppShell>
            </AppProvider>
          </MswProvider>
        ) : (
          <ConfigurationScreen message={error ?? "MSW could not be initialized."} />
        )}
      </body>
    </html>
  );
}
