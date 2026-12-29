"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { MSW_ENABLED } from "@/lib/msw-config";

type MswContextValue = {
  ready: boolean;
  error: string | null;
};

const MswContext = createContext<MswContextValue>({
  ready: false,
  error: null,
});

export function MswProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(
    MSW_ENABLED ? null : "MSW is disabled in this environment.",
  );

  useEffect(() => {
    let active = true;

    if (!MSW_ENABLED) return;

    import("../../mocks/browser")
      .then(async ({ worker }) => {
        await worker.start({
          onUnhandledFrame: "bypass",
          serviceWorker: { url: "/mockServiceWorker.js" },
        });
        if (active) setReady(true);
      })
      .catch((reason: unknown) => {
        if (!active) return;
        setError(
          reason instanceof Error
            ? `MSW failed to start: ${reason.message}`
            : "MSW failed to start",
        );
      });

    return () => {
      active = false;
    };
  }, []);

  const value = useMemo(() => ({ ready, error }), [ready, error]);
  return <MswContext.Provider value={value}>{children}</MswContext.Provider>;
}

export function useMsw() {
  return useContext(MswContext);
}
