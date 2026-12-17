import { z } from "zod";
import {
  emptyStringToUndefined,
  parseRequestPart,
  strictQueryString,
  strictIntQuery,
} from "../../../../utils/validation.util.js";

export const getPartnersQuerySchema = z
  .object({
    search: strictQueryString("Search", 100),
    visible: z.preprocess(
      emptyStringToUndefined,
      z
        .union([
          z.boolean(),
          z.enum(["true", "false", "all"]),
        ])
        .optional()
    ),
    category: strictQueryString("Category", 50),
    page: strictIntQuery("Page", { defaultValue: 1, min: 1, max: 100000 }),
    limit: strictIntQuery("Limit", { defaultValue: 20, min: 1, max: 100 }),
  })
  .strict();

export const validatePartnersQuery = parseRequestPart(
  getPartnersQuerySchema,
  "query"
);
