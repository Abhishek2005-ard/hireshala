import { z } from "zod";
import {
  parseRequestPart,
  strictQueryString,
  strictIntQuery,
  scalarDateQuery,
} from "../../../../utils/validation.util.js";

export const getAuditLogsQuerySchema = z
  .object({
    search: strictQueryString("Search", 100),
    action: strictQueryString("Action", 100),
    module: strictQueryString("Module", 100),
    userId: strictQueryString("User ID", 100),
    startDate: scalarDateQuery("startDate"),
    endDate: scalarDateQuery("endDate"),
    page: strictIntQuery("Page", { defaultValue: 1, min: 1, max: 100000 }),
    limit: strictIntQuery("Limit", { defaultValue: 10, min: 1, max: 100 }),
  })
  .strict();

export const validateAuditLogsQuery = parseRequestPart(
  getAuditLogsQuerySchema,
  "query"
);
