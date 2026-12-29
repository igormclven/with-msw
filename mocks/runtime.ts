import { HttpResponse } from "msw";

import type { FailureMode, MockConfig, RequestLogEntry } from "./types";

const defaultConfig: MockConfig = {
  latencyMs: 350,
  failureMode: "none",
};

let config: MockConfig = { ...defaultConfig };
let requestLog: RequestLogEntry[] = [];

function wait(milliseconds: number) {
  if (milliseconds <= 0) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function record(entry: Omit<RequestLogEntry, "id" | "timestamp">) {
  requestLog.unshift({
    ...entry,
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
  });
  requestLog = requestLog.slice(0, 50);
}

export function getMockConfig(): MockConfig {
  return { ...config };
}

export function updateMockConfig(patch: Partial<MockConfig>): MockConfig {
  config = { ...config, ...patch };
  return getMockConfig();
}

export function getRequestLog(): RequestLogEntry[] {
  return structuredClone(requestLog);
}

export function resetMockRuntime() {
  config = { ...defaultConfig };
  requestLog = [];
}

export async function withMockBehavior(
  method: string,
  path: string,
  handler: () => Response | Promise<Response>,
): Promise<Response> {
  const startedAt = performance.now();
  await wait(config.latencyMs);

  if (config.failureMode === "network") {
    record({
      method,
      path,
      status: 0,
      durationMs: Math.round(performance.now() - startedAt),
    });
    return HttpResponse.error();
  }

  if (config.failureMode === "server") {
    record({
      method,
      path,
      status: 500,
      durationMs: Math.round(performance.now() - startedAt),
    });
    return HttpResponse.json({ error: "Simulated server failure" }, { status: 500 });
  }

  try {
    const response = await handler();
    record({
      method,
      path,
      status: response.status,
      durationMs: Math.round(performance.now() - startedAt),
    });
    return response;
  } catch (error) {
    record({
      method,
      path,
      status: 500,
      durationMs: Math.round(performance.now() - startedAt),
    });
    return HttpResponse.json(
      {
        error: error instanceof Error ? error.message : "Unexpected mock failure",
      },
      { status: 500 },
    );
  }
}

export function isFailureMode(value: unknown): value is FailureMode {
  return value === "none" || value === "server" || value === "network";
}
