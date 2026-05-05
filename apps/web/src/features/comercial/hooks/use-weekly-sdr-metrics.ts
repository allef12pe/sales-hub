"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { apiClient } from "@/shared/api";
import type { WeeklySdrDashboard, WeeklySdrMetrics } from "@sales-hub/contracts";

export type SdrFetchStatus = "pending" | "loading" | "done" | "error";

interface Args {
  weekStart: string;
  weekEnd: string;
  sdrIds: string[];
  enabled: boolean;
  /**
   * Optional token: change to force a re-run with otherwise-identical args.
   * Useful when the user clicks "Buscar" with the same selection.
   */
  bustToken?: number;
}

interface Return {
  /** Per-SDR fetch status — drives skeleton/data/error rendering. */
  statusBySdrId: Map<string, SdrFetchStatus>;
  /** Per-SDR metrics row, populated as fetches complete. */
  metricsBySdrId: Map<string, WeeklySdrMetrics>;
  /** Per-SDR error message (when status=error). */
  errorBySdrId: Map<string, string>;
  /** True when at least one SDR is still pending or loading. */
  isFetching: boolean;
  /** Retry one SDR (re-runs the fetch + updates that row only). */
  retrySingleSdr: (sdrId: string) => Promise<void>;
}

/**
 * Sequential per-SDR fetcher: one HTTP call at a time, in `sdrIds` order.
 * UI updates as each row finishes — better perceived latency than waiting
 * for the full dashboard to load.
 *
 * Why sequential and not parallel:
 *   - Nutshell rate-limits bursts. Parallel = throttled = slower in practice.
 *   - Sequential means each row appears as soon as its data is ready.
 *   - User can interrupt by changing filters (cancellation flag).
 */
export function useWeeklySdrMetrics({
  weekStart,
  weekEnd,
  sdrIds,
  enabled,
  bustToken = 0,
}: Args): Return {
  const [statusBySdrId, setStatusBySdrId] = useState<Map<string, SdrFetchStatus>>(
    new Map(),
  );
  const [metricsBySdrId, setMetricsBySdrId] = useState<Map<string, WeeklySdrMetrics>>(
    new Map(),
  );
  const [errorBySdrId, setErrorBySdrId] = useState<Map<string, string>>(new Map());

  /** Cancel previous run when args change. Set to true → in-flight loop bails. */
  const runIdRef = useRef(0);

  // Stable key for effect dep — avoids re-running on identical-content arrays.
  // bustToken bumps to force a re-run when caller wants refresh on identical args.
  const key = `${weekStart}|${weekEnd}|${enabled}|${bustToken}|${[...sdrIds].sort().join(",")}`;

  useEffect(() => {
    if (!enabled || sdrIds.length === 0 || !weekStart || !weekEnd) {
      setStatusBySdrId(new Map());
      setMetricsBySdrId(new Map());
      setErrorBySdrId(new Map());
      return;
    }

    runIdRef.current += 1;
    const runId = runIdRef.current;

    // Reset state and seed all selected SDRs as pending.
    setMetricsBySdrId(new Map());
    setErrorBySdrId(new Map());
    setStatusBySdrId(new Map(sdrIds.map((id) => [id, "pending" as SdrFetchStatus])));

    (async () => {
      for (const sdrId of sdrIds) {
        if (runIdRef.current !== runId) return; // cancelled

        setStatusBySdrId((prev) => {
          const n = new Map(prev);
          n.set(sdrId, "loading");
          return n;
        });

        try {
          const result = await apiClient.get<WeeklySdrDashboard>(
            "/api/metrics/prevendas/weekly-sdr",
            { params: { weekStart, weekEnd, sdrIds: sdrId } },
          );
          if (runIdRef.current !== runId) return; // cancelled mid-flight

          const row = result[0];
          if (row) {
            // Row may include `error` field from backend — flag as errored.
            setMetricsBySdrId((prev) => new Map(prev).set(sdrId, row));
            if (row.error) {
              setErrorBySdrId((prev) => new Map(prev).set(sdrId, row.error ?? "erro"));
              setStatusBySdrId((prev) => new Map(prev).set(sdrId, "error"));
            } else {
              setStatusBySdrId((prev) => new Map(prev).set(sdrId, "done"));
            }
          } else {
            setStatusBySdrId((prev) => new Map(prev).set(sdrId, "done"));
          }
        } catch (err) {
          if (runIdRef.current !== runId) return;
          const msg = err instanceof Error ? err.message : String(err);
          setErrorBySdrId((prev) => new Map(prev).set(sdrId, msg));
          setStatusBySdrId((prev) => new Map(prev).set(sdrId, "error"));
        }
      }
    })();

    return () => {
      // Bumping runId invalidates the in-flight loop.
      runIdRef.current += 1;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- key encodes deps
  }, [key]);

  const retrySingleSdr = useCallback(
    async (sdrId: string) => {
      setStatusBySdrId((prev) => new Map(prev).set(sdrId, "loading"));
      setErrorBySdrId((prev) => {
        const n = new Map(prev);
        n.delete(sdrId);
        return n;
      });
      try {
        const result = await apiClient.get<WeeklySdrDashboard>(
          "/api/metrics/prevendas/weekly-sdr",
          { params: { weekStart, weekEnd, sdrIds: sdrId } },
        );
        const row = result[0];
        if (row) {
          setMetricsBySdrId((prev) => new Map(prev).set(sdrId, row));
          if (row.error) {
            setErrorBySdrId((prev) => new Map(prev).set(sdrId, row.error ?? "erro"));
            setStatusBySdrId((prev) => new Map(prev).set(sdrId, "error"));
          } else {
            setStatusBySdrId((prev) => new Map(prev).set(sdrId, "done"));
          }
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        setErrorBySdrId((prev) => new Map(prev).set(sdrId, msg));
        setStatusBySdrId((prev) => new Map(prev).set(sdrId, "error"));
      }
    },
    [weekStart, weekEnd],
  );

  const isFetching = [...statusBySdrId.values()].some(
    (s) => s === "pending" || s === "loading",
  );

  return {
    statusBySdrId,
    metricsBySdrId,
    errorBySdrId,
    isFetching,
    retrySingleSdr,
  };
}
