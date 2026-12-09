import { type NextFunction, type Request, type Response } from "express";
import { HydratedDocument, Types } from "mongoose";
import { AppError } from "../../../common/utils/globalErrorHandling.js";
import cloudinary from "../../../common/utils/cloudinary.js";

import {
    assertCanDeleteComment,
    assertCommentOwner,
} from "./comment.helper.js";
import { CommentRepository } from "../../repositories/comment.repository.js";
import { PostsRepository } from "../../repositories/posts.repository.js";
import { PostAvaliability } from "../../../common/utils/post.avaliability.js";
import { AllowEnum, OnModelEnum } from "../../../common/enum/user.enum.js";
import { IComment } from "../../models/comment.model.js";
import { IPost } from "../../models/post.model.js";
import notificationService from "../../services/notification.service.js";

const MAX_COMMENT_ATTACHMENTS = 5;

class CommentService {
    private readonly _commentRepo = new CommentRepository(); 
    private readonly _postRepo = new PostsRepository(); 

    private _destroyUploadedFiles = async (files: Express.Multer.File[]) => {
        await this._destroyPublicIds(
            files
                .map((file) => file.filename)
                .filter((publicId): publicId is string => Boolean(publicId)),
        );
    };

    private _destroyPublicIds = async (publicIds: string[]) => {
        await Promise.all(
            publicIds.map((publicId) =>
                cloudinary.uploader.destroy(publicId, {
                    resource_type: "image",
                }),
            ),
        );
    };

    createComment = async (req: Request, res: Response, next: NextFunction) => {
        const { content,onModel } = req.body;
        const { folderId } = req;
        const {postId , commentId} = req.params as {postId:string,commentId?:string};
        const files = Array.isArray(req.files) ? req.files : [];
        const attachments = files.map((file) => ({
            url: file.path,
            publicId: file.filename,
        }));

        let doc:HydratedDocument<IComment | IPost> | null = null;
        if(onModel === OnModelEnum.Comment && commentId){
            const comment = await this._commentRepo.findOne({
                filter:{
                    _id: new Types.ObjectId(commentId),
                    refId: new Types.ObjectId(postId),
                },
                options:{
                    populate:[
                        {
                            path:"refId",
                            match:{
                            _id: new Types.ObjectId(postId),
                            $or:[...PostAvaliability(req)],
                            allowComment:AllowEnum.allow
                            }
                        }
                    ]
                }
            })
            if(!comment?.refId) {
                await this._destroyUploadedFiles(files)
                throw new AppError("comment not found or you don't have access to it",404)
            }
            doc = comment
        }
        else if(onModel === OnModelEnum.Post && !commentId){
            const post = await this._postRepo.findOne({
                filter:{
                    _id: new Types.ObjectId(postId),
                    $or:[...PostAvaliability(req)],
                    allowComment:AllowEnum.allow
                }
            })
            if(!post) {
                await this._destroyUploadedFiles(files)
                throw new AppError("post not found or you don't have access to it",404)
            }
            doc = post
        }
        else{
            await this._destroyUploadedFiles(files)
            throw new AppError("invalid onModel or commentId",400)
        }





        if (!doc) {
            await this._destroyUploadedFiles(files);
            throw new AppError("invalid comment target", 400);
        }

        let comment;
        try {
            [comment] = await this._commentRepo.create({
                content,
                refId: doc._id,
                onModel,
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

        if (doc.createdBy.toString() !== req.user._id.toString()) {
            await notificationService.notify({
                recipient_id: doc.createdBy,
                sender_id: req.user._id,
                type:
                    onModel === OnModelEnum.Comment
                        ? "comment_reply"
                        : "comment_on_post",
                target_id: comment._id,
                data: {
                    title: "you have a new comment",
                    body: "you have a new comment",
                },
            });
        }

        res.locals.data = comment;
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
            search: { refId: postId, onModel: OnModelEnum.Post },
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
            search: { refId: postId, onModel: OnModelEnum.Post },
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
        const files = Array.isArray(req.files) ? req.files : [];
        let saved = false;

        try {
            assertCommentOwner(comment, req.user._id);

            const { content, removeFiles } = req.body;
            const newAttachments = files.map((file) => ({
                url: file.path,
                publicId: file.filename,
            }));
            const requestedRemovals: string[] = Array.isArray(removeFiles)
                ? removeFiles.filter((id): id is string => typeof id === "string")
                : [];
            const filesToRemove = [...new Set(requestedRemovals)];

            if (filesToRemove.some((publicId) =>
                !comment.attachments.some((a) => a.publicId === publicId),
            )) {
                throw new AppError("some files not exist on comment", 400);
            }

            const nextAttachments = [
                ...comment.attachments.filter((a) => !filesToRemove.includes(a.publicId)),
                ...newAttachments,
            ];
            if (nextAttachments.length > MAX_COMMENT_ATTACHMENTS) {
                throw new AppError("comment can have at most 5 attachments", 400);
            }

            const nextContent = content === undefined ? comment.content : content;
            if (!nextContent?.trim() && nextAttachments.length === 0) {
                throw new AppError("content or at least one attachment is required", 400);
            }

            comment.attachments = nextAttachments;
            if (content !== undefined) comment.content = content;

            await comment.save();
            saved = true;
            if (filesToRemove.length) await this._destroyPublicIds(filesToRemove);

            res.locals.data = comment;
            res.locals.statusCode = 200;
            next();
        } catch (error) {
            if (!saved && files.length) await this._destroyUploadedFiles(files);
            throw error;
        }
    };

    deleteComment = async (req: Request, res: Response, next: NextFunction) => {
        const comment = req.comment;
        await assertCanDeleteComment(comment, req.user._id);

        const replies = await this._commentRepo.find({
            filter: { refId: comment._id, onModel: OnModelEnum.Comment },
        });
        const publicIdsToDestroy = [
            ...comment.attachments,
            ...replies.flatMap((reply) => reply.attachments),
        ].map((attachment) => attachment.publicId);

        const { deletedCount } = await this._commentRepo.deleteOne({
            filter: { _id: comment._id },
        });
        if (!deletedCount) throw new AppError("failed to delete comment", 500);

        if (replies.length) {
            await this._commentRepo.deleteMany({
                filter: { refId: comment._id, onModel: OnModelEnum.Comment },
            });
        }
        if (publicIdsToDestroy.length) await this._destroyPublicIds(publicIdsToDestroy);

        res.locals.data = comment;
        res.locals.message = "comment deleted successfully";
        res.locals.statusCode = 200;
        next();
    };
}

export default new CommentService();
