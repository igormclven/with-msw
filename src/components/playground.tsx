"use client";

import { useCallback, useEffect, useState } from "react";

import { useApp } from "@/app/app-provider";
import { formatDate } from "@/lib/format";
import type { FailureMode, RequestLogEntry } from "../../mocks/types";

import styles from "./playground.module.css";

export function Playground() {
  const { config, ready, error, updateConfig, refreshRequests, resetMocks } = useApp();
  const [latencyOverride, setLatencyOverride] = useState<number | null>(null);
  const [failureOverride, setFailureOverride] = useState<FailureMode | null>(null);
  const [requests, setRequests] = useState<RequestLogEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const latencyMs = latencyOverride ?? config.latencyMs;
  const failureMode = failureOverride ?? config.failureMode;

  const loadRequests = useCallback(async () => {
    if (!ready) return;
    try {
      setRequests(await refreshRequests());
    } catch {
      // The main MSW status banner already surfaces connectivity errors.
    }
  }, [ready, refreshRequests]);

  useEffect(() => {
    if (!ready) return;
    const timeout = setTimeout(() => void loadRequests(), 0);
    const interval = setInterval(() => void loadRequests(), 1500);
    return () => {
      clearTimeout(timeout);
      clearInterval(interval);
    };
  }, [loadRequests, ready]);

  const applySettings = async () => {
    setSaving(true);
    setMessage(null);
    try {
      await updateConfig({ latencyMs, failureMode });
      setLatencyOverride(null);
      setFailureOverride(null);
      setMessage("Mock behavior updated.");
      await loadRequests();
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : "Unable to update settings");
    } finally {
      setSaving(false);
    }
  };

  const reset = async () => {
    if (!window.confirm("Reset all mock data, settings, and request history?")) return;
    setResetting(true);
    setMessage(null);
    try {
      await resetMocks();
      setLatencyOverride(null);
      setFailureOverride(null);
      setRequests([]);
      setMessage("Mock environment restored to its seed state.");
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : "Unable to reset mocks");
    } finally {
      setResetting(false);
    }
  };

  const changed = latencyMs !== config.latencyMs || failureMode !== config.failureMode;

  return (
    <div className={styles.playground}>
      <header className={styles.header}>
        <div>
          <span className="eyebrow">Network laboratory</span>
          <h1>MSW Playground</h1>
          <p>
            Change how the shared handlers behave, then watch the catalog and review requests
            respond in real time.
          </p>
        </div>
        <div className={styles.statusCard}>
          <span className={ready ? styles.liveDot : styles.pendingDot} aria-hidden="true" />
          <div>
            <strong>{ready ? "Interception active" : "Waiting for MSW"}</strong>
            <small>{error ?? "Browser and server handlers are ready"}</small>
          </div>
        </div>
      </header>

      <div className={styles.grid}>
        <section className={styles.panel} aria-labelledby="behavior-title">
          <div className={styles.panelHeading}>
            <div>
              <span className="eyebrow">Behavior</span>
              <h2 id="behavior-title">Shape the next response</h2>
            </div>
          </div>

          <label className="field">
            <span>Artificial latency: {latencyMs} ms</span>
            <input
              type="range"
              min="0"
              max="3000"
              step="50"
              value={latencyMs}
              onChange={(event) => setLatencyOverride(Number(event.target.value))}
            />
          </label>

          <label className="field">
            <span>Failure mode</span>
            <select
              className="select"
              value={failureMode}
              onChange={(event) => setFailureOverride(event.target.value as FailureMode)}
            >
              <option value="none">No failure</option>
              <option value="server">HTTP 500 server error</option>
              <option value="network">Network error</option>
            </select>
          </label>

          <div className={styles.actions}>
            <button
              type="button"
              className="button button--accent"
              disabled={!ready || saving || !changed}
              onClick={() => void applySettings()}
            >
              {saving ? "Applying…" : "Apply behavior"}
            </button>
            <button
              type="button"
              className="button button--secondary"
              disabled={!ready || resetting}
              onClick={() => void reset()}
            >
              {resetting ? "Resetting…" : "Reset everything"}
            </button>
          </div>

          {message ? <output className="notice notice--success">{message}</output> : null}

          <div className={styles.tip}>
            <strong>Try this:</strong> set a 1500 ms delay, open the library, and watch the request
            duration. Then switch to HTTP 500 and reload the catalog to see the error state.
          </div>
        </section>

        <section className={styles.panel} aria-labelledby="requests-title">
          <div className={styles.panelHeading}>
            <div>
              <span className="eyebrow">Live traffic</span>
              <h2 id="requests-title">Recent requests</h2>
            </div>
            <button
              type="button"
              className="button button--secondary button--small"
              disabled={!ready || loading}
              onClick={() => {
                setLoading(true);
                void loadRequests().finally(() => setLoading(false));
              }}
            >
              {loading ? "Refreshing…" : "Refresh"}
            </button>
          </div>

          {requests.length === 0 ? (
            <div className={styles.emptyLog}>
              <p>No data requests recorded yet.</p>
              <small>Open the library or submit a review to generate traffic.</small>
            </div>
          ) : (
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Method</th>
                    <th>Path</th>
                    <th>Status</th>
                    <th>Duration</th>
                    <th>Time</th>
                  </tr>
                </thead>
                <tbody>
                  {requests.map((entry) => (
                    <tr key={entry.id}>
                      <td>
                        <code>{entry.method}</code>
                      </td>
                      <td className={styles.path}>{entry.path}</td>
                      <td>
                        <span
                          className={
                            entry.status >= 400 || entry.status === 0
                              ? styles.badStatus
                              : styles.goodStatus
                          }
                        >
                          {entry.status === 0 ? "network" : entry.status}
                        </span>
                      </td>
                      <td>{entry.durationMs} ms</td>
                      <td>{formatDate(entry.timestamp)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      <section className={styles.endpoints}>
        <span className="eyebrow">Available mock endpoints</span>
        <div>
          <code>GET /api/books</code>
          <code>GET /api/books/:slug</code>
          <code>POST /api/books/:slug/reviews</code>
          <code>PATCH /api/reviews/:id</code>
          <code>DELETE /api/reviews/:id</code>
        </div>
      </section>
    </div>
  );
}
