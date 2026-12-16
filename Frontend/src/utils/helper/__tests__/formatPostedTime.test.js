import { describe, it, expect, vi, afterEach } from "vitest";
import { formatPostedTime } from "../formatPostedTime";

describe("formatPostedTime", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it.each([
    [0, "Today"],
    [1, "1 day ago"],
    [6, "6 days ago"],
    [7, "1 week ago"],
    [29, "4 weeks ago"],
    [30, "1 month ago"],
    [364, "12 months ago"],
    [365, "1 year ago"],
    [730, "2 years ago"],
  ])("formats a post from %i calendar days ago", (daysAgo, expected) => {
    const now = new Date(2026, 5, 15, 12);
    vi.useFakeTimers();
    vi.setSystemTime(now);

    const postedAt = new Date(now);
    postedAt.setDate(postedAt.getDate() - daysAgo);

    expect(formatPostedTime(postedAt)).toBe(expected);
  });

  it.each([undefined, null, "", false, {}, "not-a-date"])("returns nothing for missing or invalid dates", (date) => {
    expect(formatPostedTime(date)).toBe("");
  });

  it("returns nothing for future dates, including later today", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 5, 15, 12));

    expect(formatPostedTime(new Date(2026, 5, 15, 13))).toBe("");
    expect(formatPostedTime(new Date(2026, 5, 16, 11))).toBe("");
  });
});
