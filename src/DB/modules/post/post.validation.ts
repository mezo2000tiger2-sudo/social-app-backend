import * as z from "zod";
import { generalRules } from "../../../common/utils/generalRules.js";
import { AllowEnum, AvailabilityEnum } from "../../../common/enum/user.enum.js";

export const createPostSchema = {
    body: z
        .strictObject({
            content: z.string().min(1).trim().optional(),
            attachments: z.array(generalRules.file).optional(),
            allowComment: z.enum(AllowEnum).default(AllowEnum.allow),
            availability: z
                .enum(AvailabilityEnum)
                .default(AvailabilityEnum.public),
            tags: z.array(generalRules.id).optional(),
        })
        .superRefine((args, ctx) => {
            if (!args.content && !args.attachments?.length) {
                ctx.addIssue({
                    code: "custom",
                    message: "content is required",
                    origin: ["content"],
                });
            }

            if (args?.tags?.length) {
                const uniqueTags = new Set(args.tags);
                if (args.tags.length !== uniqueTags.size) {
                    ctx.addIssue({
                        code: "custom",
                        message: "Duplicate on tags id",
                        origin: ["tags"],
                    });
                }
            }
        }),
};
export const updatePostSchema = {
    body: z
        .strictObject({
            content: z.string().min(1).trim().optional(),
            attachments: z.array(generalRules.file).optional(),
            allowComment: z.enum(AllowEnum).default(AllowEnum.allow),
            availability: z
                .enum(AvailabilityEnum)
                .default(AvailabilityEnum.public),
            tags: z.array(generalRules.id).optional(),
            removeTags: z.array(generalRules.id).optional(),
            removeFiles: z.array(z.string()).optional(),
        })
        .superRefine((args, ctx) => {
            if (!args.content && !args.attachments?.length) {
                ctx.addIssue({
                    code: "custom",
                    message: "content is required",
                    origin: ["content"],
                });
            }

            if (args?.tags?.length) {
                const uniqueTags = new Set(args.tags);
                if (args.tags.length !== uniqueTags.size) {
                    ctx.addIssue({
                        code: "custom",
                        message: "Duplicate on tags id",
                        origin: ["tags"],
                    });
                }
            }
        }),
};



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

export const getMyPostsSchema = {
    query: z.strictObject(paginationSchema),
};

export const getUserPostsSchema = {
    params: z.strictObject({
        userId: generalRules.id,
    }),
    query: z.strictObject(paginationSchema),
};
export const likePostSchema = {
    params: z.strictObject({
        postId: generalRules.id,
    }),
};

const postIdParamSchema = {
    postId: generalRules.id,
};

export const getMyPostSchema = {
    params: z.strictObject(postIdParamSchema),
};

export const getPostSchema = {
    params: z.strictObject(postIdParamSchema),
};

export const deletePostSchema = {
    params: z.strictObject(postIdParamSchema),
};
