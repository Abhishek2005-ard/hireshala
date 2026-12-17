const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

export function formatPostedTime(date) {
  if (
    date == null ||
    (typeof date !== "string" && typeof date !== "number" && !(date instanceof Date)) ||
    (typeof date === "string" && !date.trim())
  ) {
    return "";
  }

  const postedAt = date instanceof Date ? date : new Date(date);
  const postedTimestamp = postedAt.getTime();
  const now = new Date();

  if (Number.isNaN(postedTimestamp) || postedTimestamp > now.getTime()) return "";

  const postedDay = Date.UTC(
    postedAt.getFullYear(),
    postedAt.getMonth(),
    postedAt.getDate()
  );
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const calendarDaysAgo = Math.round((today - postedDay) / MILLISECONDS_PER_DAY);

  if (calendarDaysAgo === 0) return "Today";
  if (calendarDaysAgo < 7) return `${calendarDaysAgo} day${calendarDaysAgo === 1 ? "" : "s"} ago`;
  if (calendarDaysAgo < 30) {
    const weeksAgo = Math.floor(calendarDaysAgo / 7);
    return `${weeksAgo} week${weeksAgo === 1 ? "" : "s"} ago`;
  }
  if (calendarDaysAgo < 365) {
    const monthsAgo = Math.floor(calendarDaysAgo / 30);
    return `${monthsAgo} month${monthsAgo === 1 ? "" : "s"} ago`;
  }

  const yearsAgo = Math.floor(calendarDaysAgo / 365);
  return `${yearsAgo} year${yearsAgo === 1 ? "" : "s"} ago`;
}
