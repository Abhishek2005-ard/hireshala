import {
  loadAllEnrichedPayments,
  findEnrichedPaymentById,
} from "../repositories/payment-management.repository.js";
import {
  matchesPaymentFilters,
  computePaymentKpiStats,
  computeCollectionTrends,
  computeRevenueByService,
  formatPaymentReceiptText,
} from "../utils/payment-management.utils.js";
import ApiError from "../../../../utils/apiError.util.js";
import { sanitizeCsvCell } from "../../reports/exporters/csv.exporter.js";

const CSV_HEADERS = [
  "S.No",
  "HS Unique ID",
  "Name",
  "Email ID",
  "Mobile No",
  "Transaction ID",
  "Service Name",
  "Amount",
  "Payment Method",
  "UTR No",
  "Payment Date",
  "Service Expiry Date",
  "Payment Status",
];

const escapeCsvValue = (val) => {
  if (val === null || val === undefined) return "";
  const raw = String(val);
  const str = sanitizeCsvCell(raw);
  if (str !== raw || str.includes(",") || str.includes('"') || str.includes("\n") || str.includes("\r")) {
    return `"${str.replaceAll('"', '""')}"`;
  }
  return str;
};

/**
 * Get dashboard stats scoped optionally by service/moduleType.
 */
export const getStatsService = async ({ service, moduleType } = {}) => {
  const allPayments = await loadAllEnrichedPayments();
  return computePaymentKpiStats(allPayments, { service, moduleType });
};

/**
 * Get overall payment summary KPIs across all services.
 */
export const getPaymentSummaryService = async () => {
  const allPayments = await loadAllEnrichedPayments();
  return computePaymentKpiStats(allPayments);
};

/**
 * Get real collection trend buckets ("today", "week", "month", "year").
 */
export const getPaymentTrendsService = async ({ period = "week", service, moduleType } = {}) => {
  const allPayments = await loadAllEnrichedPayments();
  return computeCollectionTrends(allPayments, { period, service, moduleType });
};

/**
 * Get full collection analytics payload: trend series + revenue breakdown by service.
 */
export const getPaymentAnalyticsService = async ({
  trendPeriod = "week",
  revenuePeriod = "year",
  service,
  moduleType,
} = {}) => {
  const allPayments = await loadAllEnrichedPayments();
  return {
    trends: computeCollectionTrends(allPayments, { period: trendPeriod, service, moduleType }),
    revenueByService: computeRevenueByService(allPayments, { period: revenuePeriod }),
  };
};

/**
 * Get paginated, enriched list of payments matching filters.
 */
export const getPaymentsService = async ({
  search,
  status,
  service,
  moduleType,
  startDate,
  endDate,
  page = 1,
  limit = 10,
} = {}) => {
  const allPayments = await loadAllEnrichedPayments();
  const filtered = allPayments.filter((row) =>
    matchesPaymentFilters(row, { search, status, service, moduleType, startDate, endDate })
  );

  const totalRecords = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalRecords / limit));
  const offset = (page - 1) * limit;
  const paged = filtered.slice(offset, offset + limit).map((row, idx) => ({
    ...row,
    sNo: offset + idx + 1,
  }));

  return {
    payments: paged,
    pagination: {
      currentPage: page,
      limit,
      totalRecords,
      totalPages,
    },
  };
};

/**
 * Get individual enriched payment details by ID.
 */
export const getPaymentByIdService = async (id) => {
  const payment = await findEnrichedPaymentById(id);
  if (!payment) {
    throw new ApiError(404, "Payment transaction record not found.");
  }
  return { ...payment, sNo: 1 };
};

/**
 * Export filtered, enriched payment records to a writable CSV stream.
 */
export const exportPaymentsCsvService = async ({
  search,
  status,
  service,
  moduleType,
  startDate,
  endDate,
  writable,
}) => {
  const allPayments = await loadAllEnrichedPayments();
  const filtered = allPayments.filter((row) =>
    matchesPaymentFilters(row, { search, status, service, moduleType, startDate, endDate })
  );

  writable.write(CSV_HEADERS.join(",") + "\n");

  filtered.forEach((row, index) => {
    const csvRow = [
      index + 1,
      row.hsUniqueId,
      row.name,
      row.email,
      row.mobile,
      row.transactionId,
      row.serviceName,
      row.formattedAmount,
      row.paymentMethod,
      row.utrNo,
      row.paymentDate,
      row.serviceExpiryDate,
      row.paymentStatus,
    ]
      .map(escapeCsvValue)
      .join(",");

    writable.write(csvRow + "\n");
  });
};

/**
 * Generate plain text transaction receipt from real enriched payment fields.
 */
export const downloadReceiptService = async (id) => {
  const payment = await findEnrichedPaymentById(id);
  if (!payment) {
    throw new ApiError(404, "Payment transaction record not found.");
  }
  return formatPaymentReceiptText(payment);
};
