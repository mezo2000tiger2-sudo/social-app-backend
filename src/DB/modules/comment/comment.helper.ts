import type { NextFunction, Request, Response } from "express";
import { type HydratedDocument, Types } from "mongoose";
import { AllowEnum, OnModelEnum } from "../../../common/enum/user.enum.js";
import { AppError } from "../../../common/utils/globalErrorHandling.js";
import { IComment } from "../../models/comment.model.js";
import commentModel from "../../models/comment.model.js";
import { DBRepository } from "../../repositories/db.repository.js";
import { PostsRepository } from "../../repositories/posts.repository.js";
import { CommentRepository } from "../../repositories/comment.repository.js";
import { PostAvaliability } from "../../../common/utils/post.avaliability.js";

declare global {
    namespace Express {
        interface Request {
            comment: HydratedDocument<IComment>;
        }
    }
}

const commentRepo = new CommentRepository();
const postRepo = new PostsRepository();

export async function findCommentById(commentId: Types.ObjectId | string) {
    return commentRepo.findOne({ filter: { _id: commentId } });
}

export async function setComment(
    req: Request,
    res: Response,
    next: NextFunction,
) {
    const { commentId } = req.params;
    if (typeof commentId !== "string" || !Types.ObjectId.isValid(commentId)) {
        throw new AppError("invalid comment id", 400);
    }

    const comment = await findCommentById(commentId);
    if (!comment) throw new AppError("comment not found", 404);

    req.comment = comment;
    next();
}

export async function setCommentFolderId(
    req: Request,
    res: Response,
    next: NextFunction,
) {
    const { commentId } = req.params;
    if (typeof commentId !== "string" || !Types.ObjectId.isValid(commentId)) {
        throw new AppError("invalid comment id", 400);
    }

    const comment = await commentRepo.findOne({
        filter: { _id: commentId },
        options: {
            populate: [
                {
                    path: "postId",
                    match: {
                        $or: [...PostAvaliability(req)],
                        allowComment: AllowEnum.allow,
                    },
                },
            ],
        },
    });
    if (!comment) throw new AppError("comment not found", 404);

    req.comment = comment;
    req.folderId = String(comment.folderId);

    next();
}

export function assertCommentOwner(
    comment: HydratedDocument<IComment>,
    userId: Types.ObjectId,
) {
    if (!comment.createdBy.equals(userId)) {
        throw new AppError("you are not allowed to update this comment", 403);
    }
}

export async function assertCanDeleteComment(
    comment: HydratedDocument<IComment>,
    userId: Types.ObjectId,
) {
    const isCommentOwner = comment.createdBy.equals(userId);
    let isPostOwner = false;

    if (comment.onModel === OnModelEnum.Post) {
        const post = await postRepo.findById({
            id: comment.refId.toString(),
        });
        isPostOwner = !!post && post.createdBy.equals(userId);
    }

    if (!isCommentOwner && !isPostOwner) {
        throw new AppError("you are not allowed to delete this comment", 403);
    }
}
