import { z } from "zod";
import {
  parseRequestPart,
  strictQueryString,
  strictIntQuery,
} from "../../../../utils/validation.util.js";

export const getManagedHrAccountsQuerySchema = z
  .object({
    search: strictQueryString("Search", 100),
    status: strictQueryString("Status", 50),
  })
  .strict();

export const getRecruiterPlansQuerySchema = z
  .object({
    search: strictQueryString("Search", 100),
    filter: strictQueryString("Filter", 50),
    page: strictIntQuery("Page", { defaultValue: 1, min: 1, max: 100000 }),
    limit: strictIntQuery("Limit", { defaultValue: 10, min: 1, max: 100 }),
  })
  .strict();

export const validateManagedHrAccountsQuery = parseRequestPart(
  getManagedHrAccountsQuerySchema,
  "query"
);

export const validateRecruiterPlansQuery = parseRequestPart(
  getRecruiterPlansQuerySchema,
  "query"
);
