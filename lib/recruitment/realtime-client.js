import { useEffect, useRef } from "react";
import { createRealtimeClient } from "@neon/realtime/client";
import { apiRequest } from "./client";

const RENEW_EARLY_MS = 10_000;
const RETRY_MS = 2_000;

const clientsByUrl = new Map();

function getBrowserRealtimeClient(url) {
  let client = clientsByUrl.get(url);
  if (!client) {
    client = createRealtimeClient({ url });
    clientsByUrl.set(url, client);
  }
  return client;
}

export function useNeonLiveSync(endpoint, { admin = false, enabled = true, onChange }) {
  const callbackRef = useRef(onChange);
  callbackRef.current = onChange;

  useEffect(() => {
    if (!enabled || typeof window === "undefined") return undefined;

    let cancelled = false;
    let subscription = null;
    let renewTimer = null;
    let initialized = false;

    async function fetchSealed() {
      return apiRequest(endpoint, { method: "POST" }, admin);
    }

    function scheduleRenewal(expiresAt) {
      clearTimeout(renewTimer);
      if (cancelled) return;
      const delay = Math.max(1000, expiresAt - Date.now() - RENEW_EARLY_MS);
      renewTimer = setTimeout(async () => {
        if (cancelled || !subscription) return;
        try {
          const next = await fetchSealed();
          if (cancelled || !next?.enabled || !next?.sealedQuery) return;
          scheduleRenewal(next.sealedQuery.expiresAt);
          await subscription.renew(next.sealedQuery);
        } catch {
          if (!cancelled) {
            renewTimer = setTimeout(() => scheduleRenewal(Date.now() + RENEW_EARLY_MS), RETRY_MS);
          }
        }
      }, delay);
    }

    (async () => {
      try {
        const res = await fetchSealed();
        if (cancelled || !res?.enabled || !res?.url || !res?.sealedQuery) return;
        const client = getBrowserRealtimeClient(res.url);
        subscription = client.subscribe(res.sealedQuery);
        scheduleRenewal(res.sealedQuery.expiresAt);

        subscription.onChange((snapshot) => {
          if (cancelled || snapshot.status !== "live" || snapshot.data === undefined) return;
          if (!initialized) {
            initialized = true;
            return;
          }
          callbackRef.current?.(snapshot.data);
        });
      } catch {
        // Fallback polling remains active when Realtime is unavailable.
      }
    })();

    return () => {
      cancelled = true;
      clearTimeout(renewTimer);
      try {
        subscription?.unsubscribe();
      } catch {
        // Ignore cleanup errors.
      }
    };
  }, [endpoint, admin, enabled]);
}
