import { z } from "zod";
import {
  parseRequestPart,
  strictQueryString,
  strictIntQuery,
} from "../../../../utils/validation.util.js";

export const getSubscriptionsQuerySchema = z
  .object({
    search: strictQueryString("Search", 100),
    status: strictQueryString("Status", 50),
    planName: strictQueryString("Plan name", 100),
    page: strictIntQuery("Page", { defaultValue: 1, min: 1, max: 100000 }),
    limit: strictIntQuery("Limit", { defaultValue: 10, min: 1, max: 100 }),
  })
  .strict();

export const validateSubscriptionsQuery = parseRequestPart(
  getSubscriptionsQuerySchema,
  "query"
);
