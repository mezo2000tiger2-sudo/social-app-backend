
import type { NextFunction, Request, Response } from "express";
import { HydratedDocument, Types, type QueryFilter } from "mongoose";
import { PostsRepository } from "../../repositories/posts.repository.js";
import { IPost } from "../../models/post.model.js";
import { AvailabilityEnum } from "../../../common/enum/user.enum.js";
import { AppError } from "../../../common/utils/globalErrorHandling.js";

declare global {
    namespace Express {
        interface Request {
            // the already saved post, passed from the middleware to the service
            post: HydratedDocument<IPost>;
        }
    }
}

const postRepo = new PostsRepository();

export async function findPostsByUser(
    userId: Types.ObjectId | string,
    query: Request["query"],
    onlyPublic: boolean,
) {
    const page = Number(query.page) || 1;
    const limit = Number(query.limit) || 10;
    const filter: QueryFilter<IPost> = { createdBy: userId };
    if (onlyPublic) filter.availability = AvailabilityEnum.public;

    return postRepo.find({
        filter,
        options: { sort: { createdAt: -1 }, skip: (page - 1) * limit, limit },
    });
}

export async function findPostById(
    postId: Types.ObjectId | string,
    {
        ownerId,
        onlyPublic = false,
    }: {
        ownerId?: Types.ObjectId | string;
        onlyPublic?: boolean;
    } = {},
) {
    const filter: QueryFilter<IPost> = { _id: postId };
    if (ownerId) filter.createdBy = ownerId;
    if (onlyPublic) filter.availability = AvailabilityEnum.public;

    return postRepo.findOne({ filter });
}


export async function setPostFolderId(
    req: Request,
    res: Response,
    next: NextFunction,
) {
    const { postId } = req.params;
    if (typeof postId !== "string" || !Types.ObjectId.isValid(postId)) {
        throw new AppError("invalid post id", 400);
    }

    const post = await findPostById(postId, { ownerId: req.user._id });
    if (!post) throw new AppError("post not found", 404);

    req.post = post;
    req.folderId = post.folderId;

    next();
}
