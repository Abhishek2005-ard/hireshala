import toast from "react-hot-toast";
import { clearAuthStorage } from "./helper/storageHelper";
import { stopTokenExpirationWatcher } from "./session/tokenExpirationHandler";
import {
  ACCOUNT_DELETED_CODE,
  handleAccountDeletedSession,
} from "./session/accountDeletionHandler";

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

let activeSource = null;
let activeToken = null;
let subscriberCount = 0;

const closeActiveSource = () => {
  if (activeSource) {
    activeSource.close();
    activeSource = null;
    activeToken = null;
  }
};

/**
 * Subscribe the current authenticated tab to real-time session revocation events.
 * Returns an unsubscribe cleanup function.
 */
export const subscribeSessionRevocation = (token, redirectTo = "/candidate-login") => {
  if (!token || typeof EventSource === "undefined") {
    return () => {};
  }

  subscriberCount += 1;

  if (!activeSource || activeToken !== token) {
    closeActiveSource();
    activeToken = token;
    const url = `${BASE_API_URL}/auth/session-events`;
    const source = new EventSource(url, { withCredentials: true });

    source.addEventListener("session-revoked", (event) => {
      let reason = "";
      if (event?.data) {
        try {
          const parsed = JSON.parse(event.data);
          reason = parsed?.reason || "";
        } catch {
          // Ignore malformed event payloads and fall back to default revocation handling
        }
      }

      if (reason === ACCOUNT_DELETED_CODE) {
        handleAccountDeletedSession({
          redirectPath: redirectTo,
          onBeforeClear: closeActiveSource,
        });
        return;
      }

      closeActiveSource();
      stopTokenExpirationWatcher();
      clearAuthStorage();
      toast.error("Your password was changed. Please log in again.", {
        id: "session-revoked-toast",
      });
      if (typeof window !== "undefined") {
        window.location.replace(redirectTo);
      }
    });

    source.addEventListener("error", () => {
      if (source.readyState === EventSource.CLOSED) {
        closeActiveSource();
      }
    });

    activeSource = source;
  }

  return () => {
    subscriberCount = Math.max(0, subscriberCount - 1);
    if (subscriberCount === 0) {
      closeActiveSource();
    }
  };
};
