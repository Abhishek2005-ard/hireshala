const stripTrailingSlashes = (value) => {
  let result = String(value || "");
  while (result.endsWith("/")) {
    result = result.slice(0, -1);
  }
  return result;
};

const BASE_API_URL = stripTrailingSlashes(
  import.meta.env.VITE_BASE_URL || "http://localhost:5000/api/v1"
);

const DEFAULT_LIVE_POLL_MS = 15000;
const MIN_REFRESH_GAP_MS = 1000;
const STATUS_EVENT_NAMES = [
  "opportunity-updated",
  "opportunity-status-changed",
];

const listeners = new Set();
const statusListeners = new Set();
let sharedEventSource = null;

const dispatchToSet = (targetSet, payload) => {
  targetSet.forEach((listener) => {
    try {
      listener(payload);
    } catch {
      // Ignore subscriber errors so other listeners continue receiving events.
    }
  });
};

const parseEventPayload = (event) => {
  try {
    return JSON.parse(event?.data || "{}");
  } catch {
    return null;
  }
};

const handleRemovedEvent = (event) => {
  const payload = parseEventPayload(event);
  if (!payload) return;
  dispatchToSet(listeners, payload);
  dispatchToSet(statusListeners, {
    ...payload,
    status: payload.status || "DELETED",
  });
};

const handleStatusEvent = (event) => {
  const payload = parseEventPayload(event);
  if (!payload) return;
  dispatchToSet(statusListeners, payload);
};

const ensureConnected = () => {
  if (sharedEventSource || typeof EventSource === "undefined") return;
  try {
    sharedEventSource = new EventSource(`${BASE_API_URL}/jobs/events/stream`);
    sharedEventSource.addEventListener("opportunity-removed", handleRemovedEvent);
    STATUS_EVENT_NAMES.forEach((eventName) => {
      sharedEventSource.addEventListener(eventName, handleStatusEvent);
    });
  } catch {
    sharedEventSource = null;
  }
};

const cleanupIfUnused = () => {
  if (listeners.size > 0 || statusListeners.size > 0 || !sharedEventSource) return;
  sharedEventSource.removeEventListener("opportunity-removed", handleRemovedEvent);
  STATUS_EVENT_NAMES.forEach((eventName) => {
    sharedEventSource.removeEventListener(eventName, handleStatusEvent);
  });
  sharedEventSource.close();
  sharedEventSource = null;
};

const registerListener = (targetSet, callback) => {
  if (typeof callback !== "function") return () => {};
  targetSet.add(callback);
  ensureConnected();

  return () => {
    targetSet.delete(callback);
    cleanupIfUnused();
  };
};

/**
 * Subscribe to real-time opportunity removal events (SSE) across student views.
 * Returns an unsubscribe cleanup callback.
 */
export const subscribeOpportunityRemoved = (callback) =>
  registerListener(listeners, callback);

/**
 * Subscribe to real-time opportunity moderation status updates (DELETED, REJECTED, PUBLISHED).
 * Returns an unsubscribe cleanup callback.
 */
export const subscribeOpportunityStatusChange = (callback) =>
  registerListener(statusListeners, callback);

/**
 * Coordinates SSE status events with tab-focus/visibility refetches and a visible-tab
 * background polling fallback. Returns a single cleanup callback.
 */
export const subscribeLiveSync = ({
  onRefresh,
  onOpportunityChange,
  pollIntervalMs = DEFAULT_LIVE_POLL_MS,
  minRefreshGapMs = MIN_REFRESH_GAP_MS,
} = {}) => {
  let lastRefreshAt = 0;

  const triggerRefresh = () => {
    if (typeof onRefresh !== "function") return;
    const now = Date.now();
    if (now - lastRefreshAt < minRefreshGapMs) return;
    lastRefreshAt = now;
    onRefresh();
  };

  const unsubscribeSse =
    typeof onOpportunityChange === "function"
      ? subscribeOpportunityStatusChange(onOpportunityChange)
      : () => {};

  const handleVisibilityChange = () => {
    if (typeof document !== "undefined" && document.visibilityState === "visible") {
      triggerRefresh();
    }
  };

  const handleFocus = () => {
    triggerRefresh();
  };

  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", handleVisibilityChange);
  }
  if (typeof window !== "undefined") {
    window.addEventListener("focus", handleFocus);
  }

  const intervalId =
    pollIntervalMs > 0
      ? setInterval(() => {
          if (typeof document === "undefined" || document.visibilityState === "visible") {
            triggerRefresh();
          }
        }, pollIntervalMs)
      : null;

  return () => {
    unsubscribeSse();
    if (typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    }
    if (typeof window !== "undefined") {
      window.removeEventListener("focus", handleFocus);
    }
    if (intervalId !== null) {
      clearInterval(intervalId);
    }
  };
};
