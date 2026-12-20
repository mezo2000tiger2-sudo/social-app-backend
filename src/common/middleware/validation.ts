import type { NextFunction, Request, Response } from "express";
import type { ZodType } from "zod";
import { AppError } from "../utils/globalErrorHandling.js";
import { GraphQLError } from "graphql";
type RequestType = keyof Request;
type SchemaType = Partial<Record<RequestType, ZodType>>;

export const Validation = (schema: SchemaType) => {
    return (req: Request, res: Response, next: NextFunction) => {
        const ResultError: unknown[] = [];
        if (req.file) {
            req.body.attachment = req.file;
        }
        if (req.files) {
            req.body.attachments = req.files;
        }
        for (const key of Object.keys(schema) as RequestType[]) {
            if (!schema[key]) continue;
            const validator = schema[key].safeParse(req[key]);
            if (!validator.success) {
                ResultError.push(...validator.error.issues);
                continue;
            }
            if (key === "body") req.body = validator.data;
        }

        if (ResultError.length > 0) {
            return next(new AppError(JSON.stringify(ResultError), 400));
        }

        next();
    };
};
export const Validation_gql = async(schema: ZodType, data: any) => {
    const result = schema.safeParse(data);
    if (result.error?.message) {
        throw new GraphQLError(JSON.parse(result.error?.message));
    }
    return true;
};
