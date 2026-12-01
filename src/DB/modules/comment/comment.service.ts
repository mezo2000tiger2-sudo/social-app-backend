import { type NextFunction, type Request, type Response } from "express";
import { Types } from "mongoose";
import { AppError } from "../../../common/utils/globalErrorHandling.js";

import {
    assertCanDeleteComment,
    assertCommentOwner,
    findPostForComment,
} from "./comment.helper.js";
import { CommentRepository } from "../../repositories/comment.repository copy.js";

class CommentService {
    private readonly _commentRepo = new CommentRepository();

    createComment = async (req: Request, res: Response, next: NextFunction) => {
        const { content } = req.body;
        const postId = String(req.params.postId);

        await findPostForComment(postId);

        const [comment] = await this._commentRepo.create({
            content,
            postId: Types.ObjectId.createFromHexString(postId),
            createdBy: req.user._id,
        });

        res.locals.data = comment;
        res.locals.statusCode = 201;
        next();
    };

    getPostComments = async (req: Request, res: Response, next: NextFunction) => {
        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 10;
        const postId = Types.ObjectId.createFromHexString(
            String(req.params.postId),
        );

        const comments = await this._commentRepo.find({
            filter: { postId },
            options: {
                sort: { createdAt: -1 },
                skip: (page - 1) * limit,
                limit,
                populate: {
                    path: "createdBy",
                    select: "fName lName profileImage",
                },
            },
        });

        res.locals.data = comments;
        res.locals.statusCode = 200;
        next();
    };

    getCommentById = async (req: Request, res: Response, next: NextFunction) => {
        res.locals.data = req.comment;
        res.locals.statusCode = 200;
        next();
    };

    updateComment = async (req: Request, res: Response, next: NextFunction) => {
        const comment = req.comment;
        assertCommentOwner(comment, req.user._id);

        comment.content = req.body.content;
        await comment.save();

        res.locals.data = comment;
        res.locals.statusCode = 200;
        next();
    };

    deleteComment = async (req: Request, res: Response, next: NextFunction) => {
        const comment = req.comment;
        await assertCanDeleteComment(comment, req.user._id);

        const { deletedCount } = await this._commentRepo.deleteOne({
            filter: { _id: comment._id },
        });
        if (!deletedCount) {
            throw new AppError("failed to delete comment", 500);
        }

        res.locals.data = comment;
        res.locals.message = "comment deleted successfully";
        res.locals.statusCode = 200;
        next();
    };
}

export default new CommentService();
