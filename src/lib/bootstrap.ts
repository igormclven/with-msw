import type { BootstrapData } from "../../mocks/types";
import { MOCK_API_ORIGIN, MSW_ENABLED } from "./msw-config";

export async function loadBootstrap(): Promise<{
  data: BootstrapData | null;
  error: string | null;
}> {
  if (!MSW_ENABLED) {
    return {
      data: null,
      error: "MSW is disabled. Set NEXT_PUBLIC_ENABLE_MSW_MOCK=true to run this demo.",
    };
  }

  try {
    const response = await fetch(`${MOCK_API_ORIGIN}/api/bootstrap`, {
      cache: "no-store",
    });
    if (!response.ok) {
      return { data: null, error: `Bootstrap failed with status ${response.status}` };
    }
    return { data: (await response.json()) as BootstrapData, error: null };
  } catch (error) {
    return {
      data: null,
      error:
        error instanceof Error
          ? `Unable to initialize MSW: ${error.message}`
          : "Unable to initialize MSW",
    };
  }
}
