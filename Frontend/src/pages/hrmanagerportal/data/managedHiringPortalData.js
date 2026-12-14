/**
 * Real-Time HR Manager Portal Data Initializers
 * Hardcoded data removed - populated dynamically via Manager Management Backend API.
 */

export const INITIAL_HR_DATA = [];

export const INITIAL_TARGET_HISTORY = [];

const ISO_WITH_TZ_REGEX = /^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:?\d{2})$/i;

/**
 * Formats a target-history timestamp in IST (Asia/Kolkata) so deployed UTC servers
 * and local environments display the exact same local Indian time.
 */
export function formatTargetHistoryDateTime(entry) {
  if (!entry) return "—";

  const isObj = typeof entry === "object" && !(entry instanceof Date);
  const rawTimestamp = isObj
    ? entry.createdAt || entry.updatedAt || entry.timestamp || entry.dateTime
    : entry;

  if (!rawTimestamp) return "—";

  const hasExplicitTimestamp =
    isObj && Boolean(entry.createdAt || entry.updatedAt || entry.timestamp);
  const isDateOrNumber =
    rawTimestamp instanceof Date || typeof rawTimestamp === "number";
  const isIsoWithTz =
    typeof rawTimestamp === "string" && ISO_WITH_TZ_REGEX.test(rawTimestamp.trim());

  if (!hasExplicitTimestamp && !isDateOrNumber && !isIsoWithTz) {
    return String(rawTimestamp);
  }

  const parsed = rawTimestamp instanceof Date ? rawTimestamp : new Date(rawTimestamp);
  if (Number.isNaN(parsed.getTime())) {
    return String((isObj ? entry.dateTime : rawTimestamp) || "—");
  }

  return parsed.toLocaleString("en-GB", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

export const MIN_PORTAL_DATE = "2020-01-01";
export const MIN_PORTAL_YEAR = 2020;

const YYYY_MM_DD_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

export function formatLocalYyyyMmDd(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parseStrictLocalDate(dateStr) {
  if (typeof dateStr !== "string") return null;
  const match = dateStr.trim().match(YYYY_MM_DD_REGEX);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = new Date(year, month - 1, day);

  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return null;
  }
  return parsed;
}

export function validateSinglePortalDate(dateStr, maxDateStr = formatLocalYyyyMmDd()) {
  const parsed = parseStrictLocalDate(dateStr);
  if (!parsed) return { valid: false, date: null, reason: "format" };

  const maxDate = parseStrictLocalDate(maxDateStr) || new Date();
  maxDate.setHours(0, 0, 0, 0);
  const year = parsed.getFullYear();

  if (year < MIN_PORTAL_YEAR) {
    return { valid: false, date: parsed, reason: "past" };
  }
  if (year > maxDate.getFullYear() || parsed > maxDate) {
    return { valid: false, date: parsed, reason: "future" };
  }
  return { valid: true, date: parsed, reason: "" };
}

export function validatePortalDateRange(
  dateFrom,
  dateTo,
  maxDateStr = formatLocalYyyyMmDd()
) {
  const fromCheck = validateSinglePortalDate(dateFrom, maxDateStr);
  const toCheck = validateSinglePortalDate(dateTo, maxDateStr);
  const isOutOfBounds = (reason) => reason === "past" || reason === "future";
  const hasPast = fromCheck.reason === "past" || toCheck.reason === "past";
  const hasFuture = fromCheck.reason === "future" || toCheck.reason === "future";

  if (hasPast || hasFuture) {
    let error = `Please enter a valid date range between 01 Jan ${MIN_PORTAL_YEAR} and today.`;
    if (hasPast && hasFuture) {
      error = `Please enter a valid date range between 01 Jan ${MIN_PORTAL_YEAR} and today. Out-of-range past and future dates are not allowed.`;
    } else if (hasFuture) {
      error = `Please enter a valid date range up to today. Future dates are not allowed.`;
    } else if (hasPast) {
      error = `Please enter a valid date range from 01 Jan ${MIN_PORTAL_YEAR} onward. Dates before ${MIN_PORTAL_YEAR} are not allowed.`;
    }

    return {
      isValid: false,
      startDate: null,
      endDate: null,
      fromInvalid: isOutOfBounds(fromCheck.reason) || !fromCheck.valid,
      toInvalid: isOutOfBounds(toCheck.reason) || !toCheck.valid,
      error,
    };
  }

  const fromInvalid = !fromCheck.valid;
  const toInvalid = !toCheck.valid;

  if (fromInvalid || toInvalid) {
    return {
      isValid: false,
      startDate: null,
      endDate: null,
      fromInvalid,
      toInvalid,
      error: "Please enter valid 'From' and 'To' dates.",
    };
  }

  if (fromCheck.date > toCheck.date) {
    return {
      isValid: false,
      startDate: null,
      endDate: null,
      fromInvalid: true,
      toInvalid: true,
      error: "Invalid date range. Please ensure the 'From' date is on or before the 'To' date.",
    };
  }

  return {
    isValid: true,
    startDate: fromCheck.date,
    endDate: toCheck.date,
    fromInvalid: false,
    toInvalid: false,
    error: "",
  };
}

export default {
  INITIAL_HR_DATA,
  INITIAL_TARGET_HISTORY,
  formatTargetHistoryDateTime,
  MIN_PORTAL_DATE,
  formatLocalYyyyMmDd,
  validatePortalDateRange,
};
