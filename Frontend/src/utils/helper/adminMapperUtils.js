/**
 * Small helpers shared by the admin pages that map backend records to what the UI reads
 * (Posted Jobs, Posted Internships and Recruiter Accounts).
 */

export const pad = (n) => String(n).padStart(2, "0");

/**
 * Format a date-like value as YYYY-MM-DD in local time.
 * Returns an empty string for a missing or invalid value.
 */
export const toDateOnly = (value) => {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

/**
 * Own-property lookup, so inherited keys such as "constructor" or "__proto__"
 * never match. Returns null when the key is not present.
 */
export const lookup = (map, key) => (Object.hasOwn(map, key) ? map[key] : null);

/**
 * Resolve an opportunity's openings count for display or CSV export,
 * supporting both mapped (`openings`) and raw (`numberOfOpenings`) fields while preserving 0.
 */
export const formatOpenings = (item) => item?.openings ?? item?.numberOfOpenings ?? "-";

/**
 * Resolve an opportunity's Paid / Free post type from mapped or raw fields.
 */
export const resolvePostType = (item) =>
  item?.postType ||
  (item?.isPaid || String(item?.plan || "").toUpperCase() === "PREMIUM" ? "Paid" : "Free");

/**
 * Build the shared CSV column header list for admin job and internship tables.
 */
export const buildOpportunityCsvHeaders = ({
  profileHeader,
  compensationHeader,
  includePostType = false,
  postTypePosition = "afterLocation",
}) => [
  "S.NO",
  profileHeader,
  "UNIQUE ID",
  ...(includePostType && postTypePosition === "afterId" ? ["POST TYPE"] : []),
  "COMPANY",
  "RECRUITER NAME",
  "RECRUITER ID",
  "EMAIL ID",
  "MOBILE NO",
  compensationHeader,
  "NO. OF OPENINGS",
  "WORK MODE",
  "LOCATION",
  ...(includePostType && postTypePosition !== "afterId" ? ["POST TYPE"] : []),
  "DATE POSTED",
  "STATUS",
  "TOTAL APPLICATIONS",
  "SELECTED",
  "REJECTED",
  "PENDING INTERVIEW",
];

/**
 * Build the ordered header column definitions for admin job and internship tables.
 */
export const buildOpportunityTableColumns = ({
  profileLabel,
  includeJobId = false,
  idLabel = includeJobId ? "Job ID" : "",
  idKey = includeJobId ? "jobId" : "internshipId",
  compensationLabel,
  includePostType = false,
  postTypePosition = "afterLocation",
}) => {
  const postTypeSpec = "postType|Post Type|text-center min-w-[90px] whitespace-nowrap";
  const specs = [
    "sno|S.No|text-center w-[50px]",
    `profile|${profileLabel}|text-left min-w-[200px] whitespace-nowrap`,
    ...(idLabel ? [`${idKey}|${idLabel}|text-left min-w-[130px] whitespace-nowrap`] : []),
    ...(includePostType && postTypePosition === "afterId" ? [postTypeSpec] : []),
    "recruiterName|Recruiter Name|text-left min-w-[140px] whitespace-nowrap",
    "recruiterId|Recruiter ID|text-left min-w-[140px] whitespace-nowrap",
    "companyName|Company Name|text-left min-w-[150px] whitespace-nowrap",
    "mobileNo|Mobile No.|text-left min-w-[110px] whitespace-nowrap",
    "emailId|Email ID|text-left min-w-[180px] whitespace-nowrap",
    `compensation|${compensationLabel}|text-left min-w-[120px] whitespace-nowrap`,
    "openings|No. of Openings|text-center min-w-[110px] whitespace-nowrap",
    "workMode|Work Mode|text-left min-w-[100px] whitespace-nowrap",
    "location|Location|text-left min-w-[100px] whitespace-nowrap",
    ...(includePostType && postTypePosition !== "afterId" ? [postTypeSpec] : []),
    "datePosted|Date Posted|text-left min-w-[105px] whitespace-nowrap",
    "status|Status|text-center min-w-[110px] whitespace-nowrap",
    "applications|Applications|text-center min-w-[110px] whitespace-nowrap",
  ];
  return specs.map((spec) => {
    const [key, label, layout] = spec.split("|");
    return { key, label, className: `px-3 py-3 ${layout}` };
  });
};

/**
 * Shared CSV export workflow for admin job and internship tables.
 */
export const exportOpportunityCsv = ({
  records,
  emptyMessage,
  isDateRangeOnly = false,
  startDate,
  endDate,
  headers,
  mapRow,
  filePrefix,
  recordLabel,
  toast,
  exportToCsv,
}) => {
  if (records.length === 0) {
    toast.error(emptyMessage);
    return;
  }
  if (isDateRangeOnly && !startDate && !endDate) {
    toast("Exporting all records. Select a date range to filter exports.", { icon: "ℹ️" });
  }
  const rows = records.map(mapRow);
  const dateRangeSuffix = startDate && endDate ? `_${startDate}_to_${endDate}` : "";
  exportToCsv(`${filePrefix}${dateRangeSuffix}`, headers, rows);
  toast.success(`Exported ${records.length} ${recordLabel}(s) successfully`);
};

/**
 * Determine whether an item belongs to a managed recruiter and compute its fallback display ID.
 */
export const resolveRecruiterDisplay = (item, sequenceNum, { checkRole = false } = {}) => {
  const isManaged = Boolean(
    item.isManaged ||
      item.isManagedRecruiter ||
      item.recruiter?.isManaged ||
      (checkRole && item.recruiterRole?.toLowerCase().includes("managed")) ||
      (checkRole && item.recruiter?.role?.toLowerCase().includes("managed")) ||
      (item.recruiterID && String(item.recruiterID).toUpperCase().includes("HSMR")) ||
      (checkRole && item.recruiter?.id && String(item.recruiter.id).toUpperCase().includes("HSMR"))
  );
  const padNum = pad(sequenceNum);
  return item.recruiterID || item.recruiter?.id || (isManaged ? `HSMR${padNum}` : `HSR${padNum}`);
};
