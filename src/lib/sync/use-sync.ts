"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  fetchWebSync,
  flushWebSessionOutbox,
  hydrateWebStats,
  mergeWebGuestData,
  nextWebSessionRetry,
  readWebStats,
  type WebStats,
} from "@/lib/sync/web-session-events";

export function useSync(userId: string | undefined) {
  const isAuthenticated = !!userId;
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();
  const syncRef = useRef<() => void>();
  const [stats, setStats] = useState<WebStats | null>(null);

  useEffect(() => {
    const refresh = () => setStats(readWebStats());
    refresh();
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, []);

  useEffect(() => {
    if (!userId) return;
    let disposed = false;
    let busy = false;
    let requested = false;
    let merged = false;
    let hydrated = false;
    let retry: ReturnType<typeof setTimeout> | undefined;

    const sync = async () => {
      if (disposed || !navigator.onLine) return;
      if (busy) {
        requested = true;
        return;
      }
      clearTimeout(retry);
      busy = true;
      requested = false;
      try {
        if (!merged) {
          merged = await mergeWebGuestData();
          if (!merged || disposed) return;
        } else if (!(await flushWebSessionOutbox()) || disposed) {
          return;
        }
        if (hydrated) return;
        const { ok, data } = await fetchWebSync("bootstrap");
        if (!ok || disposed || nextWebSessionRetry() !== null) return;
        if (data.settings) {
          localStorage.setItem("resonance_settings", JSON.stringify({
            mode: data.settings.mode,
            speed: data.settings.speedMultiplier,
            duration: data.settings.selectedDuration,
          }));
        }
        if (data.stats) setStats(hydrateWebStats(data.stats));
        hydrated = true;
      } catch {
        // Keep the durable queue and retry initial reconciliation on reconnect.
      } finally {
        busy = false;
        if (!disposed && navigator.onLine) {
          const delay = nextWebSessionRetry();
          if (requested) retry = setTimeout(sync, 0);
          else if (delay !== null || !hydrated) retry = setTimeout(sync, delay || 30_000);
        }
      }
    };
    syncRef.current = sync;
    void sync();
    window.addEventListener("online", sync);
    return () => {
      disposed = true;
      syncRef.current = undefined;
      clearTimeout(retry);
      window.removeEventListener("online", sync);
    };
  }, [userId]);

  const onPracticeCommit = useCallback((next: WebStats) => {
    setStats(next);
    syncRef.current?.();
  }, []);

  const syncSettings = useCallback(
    (settings: { mode: string; speed: number; duration: number | null }) => {
      if (!isAuthenticated) return;

      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(async () => {
        try {
          await fetch("/api/v1/sync/settings", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              mode: settings.mode,
              speedMultiplier: settings.speed,
              selectedDuration: settings.duration,
            }),
          });
        } catch {
        }
      }, 2000);
    },
    [isAuthenticated]
  );

  return { syncSettings, onPracticeCommit, stats };
}
