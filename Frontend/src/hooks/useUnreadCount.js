import { useState, useEffect, useCallback, useRef } from "react";
import { isRequestCanceled } from "../utils/error/errorHandler";

/**
 * Custom hook to manage unread notification count with live event sync
 * @param {Function} fetchUnreadApiFn - API service function to fetch unread count
 * @returns {number} unreadCount
 */
export function useUnreadNotificationCount(fetchUnreadApiFn) {
  const [unreadCount, setUnreadCount] = useState(0);
  const mountedRef = useRef(true);
  const controllerRef = useRef(null);
  const requestIdRef = useRef(0);

  const fetchUnread = useCallback(async () => {
    if (typeof fetchUnreadApiFn !== "function") return;
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    const requestId = ++requestIdRef.current;

    try {
      const res = await fetchUnreadApiFn({ signal: controller.signal });
      if (!mountedRef.current || controller.signal.aborted || requestId !== requestIdRef.current) {
        return;
      }
      if (res?.success) {
        const payload = res.data?.data || res.data || {};
        const rawCount = payload.count ?? payload.unreadCount ?? 0;
        setUnreadCount(Number(rawCount));
      }
    } catch (err) {
      if (isRequestCanceled(err) || controller.signal.aborted || !mountedRef.current) {
        return;
      }
      console.error("Failed to fetch unread notification count:", err);
    }
  }, [fetchUnreadApiFn]);

  useEffect(() => {
    mountedRef.current = true;
    fetchUnread();

    const handleUpdate = () => {
      fetchUnread();
    };

    window.addEventListener("notification-updated", handleUpdate);
    return () => {
      mountedRef.current = false;
      controllerRef.current?.abort();
      window.removeEventListener("notification-updated", handleUpdate);
    };
  }, [fetchUnread]);

  return unreadCount;
}
