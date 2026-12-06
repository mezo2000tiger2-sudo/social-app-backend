import { type NextFunction, type Request, type Response } from "express";
import { Types } from "mongoose";
import { AppError } from "../../../common/utils/globalErrorHandling.js";
import cloudinary from "../../../common/utils/cloudinary.js";

import {
    assertCanDeleteComment,
    assertCommentOwner,
} from "./comment.helper.js";
import { CommentRepository } from "../../repositories/comment.repository.js";
import { PostsRepository } from "../../repositories/posts.repository.js";
import { PostAvaliability } from "../../../common/utils/post.avaliability.js";
import { AllowEnum } from "../../../common/enum/user.enum.js";

const MAX_COMMENT_ATTACHMENTS = 5;

class CommentService {
    private readonly _commentRepo = new CommentRepository(); 
    private readonly _postRepo = new PostsRepository(); 

    private _destroyUploadedFiles = async (files: Express.Multer.File[]) => {
        await Promise.all(
            files.map((file) =>
                cloudinary.uploader.destroy(file.filename, {
                    resource_type: "image",
                }),
            ),
        );
    };

    createComment = async (req: Request, res: Response, next: NextFunction) => {
        const { content } = req.body;
        const { folderId } = req;
        const postId = String(req.params.postId);
        const files = Array.isArray(req.files) ? req.files : [];
        const attachments = files.map((file) => ({
            url: file.path,
            publicId: file.filename,
        }));

        const post =await this._postRepo.findOne({
            filter:{
                _id:new Types.ObjectId(postId),
                $or:[...PostAvaliability(req)],
                allowComment:AllowEnum.allow
            }
        })
        if(!post) throw new AppError("post not found or you don't have access to it",404)

        let comment;
        try {
            [comment] = await this._commentRepo.create({
                content,
                postId: Types.ObjectId.createFromHexString(postId),
                createdBy: req.user._id,
                folderId: folderId,
                attachments,
            });
        } catch (error) {
            await this._destroyUploadedFiles(files);
            throw error;
        }

        if (!comment) {
            await this._destroyUploadedFiles(files);
            throw new AppError("failed to create comment", 500);
        }

        res.locals.data = comment;
        res.locals.statusCode = 201;
        next();
    };


    createReplyComment = async (req: Request, res: Response, next: NextFunction) => {
        const { content } = req.body;
        const { folderId, comment } = req;
        const postId = String(comment.postId);
        const commentId = String(req.params.commentId);


        const files = Array.isArray(req.files) ? req.files : [];
        const attachments = files.map((file) => ({
            url: file.path,
            publicId: file.filename,
        }));


        let replyComment;
        try {
            [replyComment] = await this._commentRepo.create({
                content,
                postId: Types.ObjectId.createFromHexString(postId),
                commentId: Types.ObjectId.createFromHexString(commentId), 
                createdBy: req.user._id,
                folderId: folderId,
                attachments,
            });
        } catch (error) {
            await this._destroyUploadedFiles(files);
            throw error;
        }

        if (!replyComment) {
            await this._destroyUploadedFiles(files);
            throw new AppError("failed to create reply comment", 500);
        }

        res.locals.data = replyComment;
        res.locals.statusCode = 201;
        next();
    };

    getPostComments = async (
        req: Request,
        res: Response,
        next: NextFunction,
    ) => {
        let { page = 1, limit = 10 } = req.query;

        const postId = Types.ObjectId.createFromHexString(
            String(req.params.postId),
        );

        const comments = await this._commentRepo.paginate({
            search: { postId },
            page:
                typeof page === "string" || typeof page === "number" ? page : 1,
            limit:
                typeof limit === "string" || typeof limit === "number"
                    ? limit
                    : 10,
            populate: {
                path: "createdBy",
                select: "fName lName profileImage",
            },
        });

        res.locals.data = comments;
        res.locals.statusCode = 200;
        next();
    };
    getCommentsReplies = async (
        req: Request,
        res: Response,
        next: NextFunction,
    ) => {
        let { page = 1, limit = 10 } = req.query;

        const postId = Types.ObjectId.createFromHexString(
            String(req.params.postId),
        );

        const comments = await this._commentRepo.paginate({
            search: { postId, commentId: { $exists: false } },
            page:
                typeof page === "string" || typeof page === "number" ? page : 1,
            limit:
                typeof limit === "string" || typeof limit === "number"
                    ? limit
                    : 10,
            sort: "-createdAt",
            populate: [
                {
                    path: "createdBy",
                    select: "fName lName profileImage",
                },
                {
                    path: "replies",
                    populate: {
                        path: "createdBy",
                        select: "fName lName profileImage",
                    },
                },
            ],
        });

        res.locals.data = comments;
        res.locals.statusCode = 200;
        next();
    };

    getCommentById = async (
        req: Request,
        res: Response,
        next: NextFunction,
    ) => {
        res.locals.data = req.comment;
        res.locals.statusCode = 200;
        next();
    };

    updateComment = async (req: Request, res: Response, next: NextFunction) => {
        const comment = req.comment;
        assertCommentOwner(comment, req.user._id);

        const { content, removeFiles } = req.body;
        const files = Array.isArray(req.files) ? req.files : [];
        const newAttachments = files.map((file) => ({
            url: file.path,
            publicId: file.filename,
        }));

        const filesToRemove: string[] = [];
        if (removeFiles?.length) {
            const unknownFiles = removeFiles.filter(
                (publicId: string) =>
                    !comment.attachments.some(
                        (attachment) => attachment.publicId === publicId,
                    ),
            );
            if (unknownFiles.length) {
                await this._destroyUploadedFiles(files);
                throw new AppError("some files not exist on comment", 400);
            }
            filesToRemove.push(...removeFiles);
        }

        const totalAttachments =
            comment.attachments.length - filesToRemove.length + newAttachments.length;
        if (totalAttachments > MAX_COMMENT_ATTACHMENTS) {
            await this._destroyUploadedFiles(files);
            throw new AppError("comment can have at most 5 attachments", 400);
        }

        if (filesToRemove.length) {
            await Promise.all(
                filesToRemove.map((publicId) =>
                    cloudinary.uploader.destroy(publicId, {
                        resource_type: "image",
                    }),
                ),
            );
            comment.attachments = comment.attachments.filter(
                (attachment) => !filesToRemove.includes(attachment.publicId),
            );
        }

        if (newAttachments.length) {
            comment.attachments.push(...newAttachments);
        }

        if (content !== undefined) comment.content = content;

        try {
            await comment.save();
        } catch (error) {
            if (newAttachments.length) await this._destroyUploadedFiles(files);
            throw error;
        }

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
