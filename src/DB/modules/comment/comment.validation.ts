import * as z from "zod";
import { generalRules } from "../../../common/utils/generalRules.js";
import { OnModelEnum } from "../../../common/enum/user.enum.js";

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

export const createCommentSchema = {
    params: z.strictObject({
        postId: generalRules.id,
        commentId: generalRules.id.optional(),
    }),
    body: z
        .strictObject({
            content: z.string().min(1, "content is required").trim().max(1000, "content must be at most 1000 characters").optional(),
            attachments: z.array(generalRules.file).optional(),
            onModel:z.enum([OnModelEnum.Post, OnModelEnum.Comment])
        })
        .superRefine((args, ctx) => {
            if (!args.content && !args.attachments?.length) {
                ctx.addIssue({
                    code: "custom",
                    message: "content or attachments are required",
                    path: ["content"],
                });
            }
        }),
};

export const getPostCommentsSchema = {
    params: z.strictObject({
        postId: generalRules.id,
    }),
    query: z.strictObject(paginationSchema),
};

export const getCommentsRepliesSchema = {
    params: z.strictObject({
        postId: generalRules.id,
    }),
    query: z.strictObject(paginationSchema),
};

export const getCommentSchema = {
    params: z.strictObject({
        commentId: generalRules.id,
        postId: generalRules.id.optional(),
    }),
};

export const updateCommentSchema = {
    params: z.strictObject({
        commentId: generalRules.id,
        postId: generalRules.id.optional(),
    }),
    body: z
        .strictObject({
            content: z.string().min(1, "content is required").trim().max(1000, "content must be at most 1000 characters").optional(),
            attachments: z.array(generalRules.file).optional(),
            removeFiles: z.preprocess(
                (value) => (typeof value === "string" ? [value] : value),
                z.array(z.string()).optional(),
            ),
        })
        .superRefine((args, ctx) => {
            if (
                !args.content &&
                !args.attachments?.length &&
                !args.removeFiles?.length
            ) {
                ctx.addIssue({
                    code: "custom",
                    message: "content, attachments or removeFiles are required",
                    path: ["content"],
                });
            }
        }),
};

export const deleteCommentSchema = {
    params: z.strictObject({
        commentId: generalRules.id,
        postId: generalRules.id.optional(),
    }),
};
