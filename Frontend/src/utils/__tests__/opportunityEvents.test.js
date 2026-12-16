import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  subscribeOpportunityRemoved,
  subscribeOpportunityStatusChange,
  subscribeLiveSync,
} from "../opportunityEvents";

describe("opportunityEvents", () => {
  const sseListeners = new Map();
  let closeCalls = 0;
  const origEventSource = globalThis.EventSource;

  class MockEventSource {
    addEventListener(event, cb) {
      sseListeners.set(event, cb);
    }
    removeEventListener(event) {
      sseListeners.delete(event);
    }
    close() {
      closeCalls += 1;
    }
  }

  beforeEach(() => {
    sseListeners.clear();
    closeCalls = 0;
    globalThis.EventSource = MockEventSource;
  });

  afterEach(() => {
    globalThis.EventSource = origEventSource;
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("dispatches removal and status-change SSE events and closes EventSource on cleanup", () => {
    const onRemoved = vi.fn();
    const onStatus = vi.fn();

    const unsubRemoved = subscribeOpportunityRemoved(onRemoved);
    const unsubStatus = subscribeOpportunityStatusChange(onStatus);

    sseListeners.get("opportunity-removed")({
      data: JSON.stringify({ id: "job-1" }),
    });

    expect(onRemoved).toHaveBeenCalledWith({ id: "job-1" });
    expect(onStatus).toHaveBeenCalledWith({ id: "job-1", status: "DELETED" });

    sseListeners.get("opportunity-updated")({
      data: JSON.stringify({ id: "job-1", status: "PUBLISHED" }),
    });
    expect(onStatus).toHaveBeenCalledWith({ id: "job-1", status: "PUBLISHED" });

    unsubRemoved();
    expect(closeCalls).toBe(0);
    unsubStatus();
    expect(closeCalls).toBe(1);
  });

  it("triggers throttled visibility/focus refreshes and visible-tab polling via subscribeLiveSync", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-16T10:00:00Z"));

    const onRefresh = vi.fn();
    const onOpportunityChange = vi.fn();

    const unsubscribe = subscribeLiveSync({
      onRefresh,
      onOpportunityChange,
      pollIntervalMs: 15000,
      minRefreshGapMs: 1000,
    });

    // Both visibilitychange and immediate window focus collapse into a single refresh
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      value: "visible",
    });
    document.dispatchEvent(new Event("visibilitychange"));
    window.dispatchEvent(new Event("focus"));
    expect(onRefresh).toHaveBeenCalledTimes(1);

    // Polling runs while visible
    vi.advanceTimersByTime(15000);
    expect(onRefresh).toHaveBeenCalledTimes(2);

    // SSE event routes to callback
    sseListeners.get("opportunity-status-changed")({
      data: JSON.stringify({ id: "job-2", status: "REJECTED" }),
    });
    expect(onOpportunityChange).toHaveBeenCalledWith({ id: "job-2", status: "REJECTED" });

    unsubscribe();
    vi.advanceTimersByTime(30000);
    expect(onRefresh).toHaveBeenCalledTimes(2);
    expect(closeCalls).toBe(1);
  });
});
