import * as z from "zod";
import { generalRules } from "../../../common/utils/generalRules.js";

const paginationSchema = {
    page: z.coerce
        .number()
        .int("page must be an integer")
        .min(1, "page must be at least 1")
        .optional(),
    limit: z.coerce
        .number()
        .int("limit must be an integer")
        .min(1, "limit must be at least 1")
        .max(50, "limit must be at most 50")
        .optional(),
};

export const listAlertsSchema = {
    query: z.strictObject({
        ...paginationSchema,
        is_read: z
            .union([z.boolean(), z.enum(["true", "false"])])
            .optional(),
    }),
};

export const markAlertReadSchema = {
    params: z.strictObject({
        id: generalRules.id,
    }),
};
