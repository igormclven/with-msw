"use client";

import type { ReactNode } from "react";

import { useApp } from "@/app/app-provider";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export function AppShell({ children }: { children: ReactNode }) {
  const { error, ready } = useApp();

  return (
    <div className="app-shell">
      <SiteHeader />
      {error ? (
        <div className="status-banner status-banner--error" role="alert">
          <strong>MSW needs attention.</strong> {error}
        </div>
      ) : !ready ? (
        <output className="status-banner">Starting the mock service worker…</output>
      ) : null}
      <main className="app-main">{children}</main>
      <SiteFooter />
    </div>
  );
}
