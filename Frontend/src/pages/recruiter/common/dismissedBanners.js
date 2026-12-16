import { useCallback, useEffect, useState } from "react";
import { tokenStorage } from "../../../utils/helper/tokenStorage";

const STORAGE_KEY_PREFIX = "hireshala:recruiter_dismissed_banners";
const BANNER_DISMISSED_EVENT = "hireshala:recruiter-banner-dismissed";
const MAX_STORED_DISMISSALS = 500;

const safeParseJson = (raw) => {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

/**
 * Resolves a stable identifier for the signed-in recruiter so dismissed banners
 * stay hidden across reloads and re-logins without leaking into other accounts.
 */
export const getRecruiterBannerScope = () => {
  try {
    const parsedUser = safeParseJson(localStorage.getItem("user"));
    const userId =
      parsedUser?._id ||
      parsedUser?.id ||
      parsedUser?.recruiterId ||
      parsedUser?.uniqueId ||
      parsedUser?.email ||
      parsedUser?.corporateEmail;
    if (userId) return String(userId).trim().toLowerCase();

    const explicitId = localStorage.getItem("recruiter-unique-id");
    if (explicitId) return explicitId.trim().toLowerCase();

    const parsedSignup = safeParseJson(localStorage.getItem("recruiter-signup-info"));
    const signupId = parsedSignup?.uniqueId || parsedSignup?.email;
    if (signupId) return String(signupId).trim().toLowerCase();
  } catch {
    // Ignore storage access errors (e.g. restricted environments).
  }

  const token = tokenStorage.getToken?.();
  if (token) {
    const { payload } = tokenStorage.getPayload(token);
    const tokenId =
      payload?.sub ||
      payload?.id ||
      payload?.userId ||
      payload?.uniqueId ||
      payload?.email;
    if (tokenId) return String(tokenId).trim().toLowerCase();
  }

  return "default";
};

const getStorageKey = () => `${STORAGE_KEY_PREFIX}:${getRecruiterBannerScope()}`;

/**
 * Reads the current recruiter's dismissed banner keys from localStorage.
 */
export const getDismissedBannerKeys = () => {
  try {
    const parsed = safeParseJson(localStorage.getItem(getStorageKey()));
    return new Set(Array.isArray(parsed) ? parsed.map(String) : []);
  } catch {
    return new Set();
  }
};

/**
 * Persists one or more dismissed banner keys for the current recruiter and
 * notifies mounted banner components in the same tab.
 */
export const dismissBannerKeys = (keys) => {
  const keyList = (Array.isArray(keys) ? keys : [keys])
    .filter((key) => key !== null && key !== undefined && String(key).length > 0)
    .map(String);

  const current = getDismissedBannerKeys();
  if (keyList.length === 0) return current;

  const next = new Set(current);
  keyList.forEach((key) => next.add(key));

  const trimmed = Array.from(next).slice(-MAX_STORED_DISMISSALS);
  try {
    localStorage.setItem(getStorageKey(), JSON.stringify(trimmed));
  } catch {
    // Ignore quota/storage errors while keeping in-memory dismissal functional.
  }

  if (typeof window !== "undefined" && typeof window.dispatchEvent === "function") {
    window.dispatchEvent(new CustomEvent(BANNER_DISMISSED_EVENT));
  }

  return new Set(trimmed);
};

/**
 * Builds a stable per-item dismissal key for opportunity moderation banners
 * so dismissing on one page carries across pages and reloads, while new or
 * updated moderation notices still appear.
 */
export const getOpportunityNoticeKey = (
  item,
  { testId = "notice", reasonField = "deletionReason", fallbackReason = "" } = {}
) => {
  const itemId = item?.id || item?._id || item?.jobTitle || item?.title || "";
  const reason =
    item?.[reasonField] ||
    item?.rawJob?.[reasonField] ||
    item?.rawItem?.[reasonField] ||
    fallbackReason;
  const timestamp =
    item?.deletedAt ||
    item?.rejectedAt ||
    item?.rawJob?.deletedAt ||
    item?.rawJob?.rejectedAt ||
    item?.rawItem?.deletedAt ||
    item?.rawItem?.rejectedAt ||
    "";

  return `notice:${testId}:${String(itemId)}:${String(timestamp)}:${String(reason)}`;
};

/**
 * React hook subscribing to persistent recruiter banner dismissals across
 * mounts, tabs, and auth transitions.
 */
export const useDismissedBanners = () => {
  const [dismissedKeys, setDismissedKeys] = useState(() => getDismissedBannerKeys());

  useEffect(() => {
    const sync = () => setDismissedKeys(getDismissedBannerKeys());
    window.addEventListener(BANNER_DISMISSED_EVENT, sync);
    window.addEventListener("storage", sync);
    window.addEventListener("hireshala:auth-set", sync);
    window.addEventListener("hireshala:auth-cleared", sync);
    return () => {
      window.removeEventListener(BANNER_DISMISSED_EVENT, sync);
      window.removeEventListener("storage", sync);
      window.removeEventListener("hireshala:auth-set", sync);
      window.removeEventListener("hireshala:auth-cleared", sync);
    };
  }, []);

  const dismiss = useCallback((keys) => {
    const next = dismissBannerKeys(keys);
    setDismissedKeys(next);
  }, []);

  return { dismissedKeys, dismiss };
};
