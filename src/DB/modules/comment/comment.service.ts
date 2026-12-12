import { type NextFunction, type Request, type Response } from "express";
import { HydratedDocument, Types } from "mongoose";
import { AppError } from "../../../common/utils/globalErrorHandling.js";
import R2Service from "../../services/r2.service.js";
import { StoreEnum } from "../../../common/enum/multer.enum.js";
import { getPreSignedUrls } from "../../../common/utils/r2.js";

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
    private readonly _r2 = new R2Service();

    private _deleteKeys = async (keys: string[]) => {
        if (!keys.length) return;

        await this._r2.deleteFiles(keys).catch((cleanupError) =>
            console.error("failed to delete R2 files", cleanupError),
        );
    };

    private _serializeCommentObject = async (raw: Record<string, any>) => {
        const attachmentKeys = Array.isArray(raw.attachments)
            ? raw.attachments.filter(
                  (key: unknown): key is string => typeof key === "string",
              )
            : [];
        const attachments = await getPreSignedUrls(attachmentKeys);

        const serialized: Record<string, any> = {
            ...raw,
            attachments,
            attachmentKeys,
        };

        if (
            raw.createdBy &&
            typeof raw.createdBy === "object" &&
            Array.isArray(raw.createdBy.profileImage)
        ) {
            const profileImageKeys = raw.createdBy.profileImage.filter(
                (key: unknown): key is string => typeof key === "string",
            );
            serialized.createdBy = {
                ...raw.createdBy,
                profileImage: await getPreSignedUrls(profileImageKeys),
                profileImageKeys,
            };
        }

        if (Array.isArray(raw.replies)) {
            serialized.replies = await Promise.all(
                raw.replies.map((reply: Record<string, any>) =>
                    this._serializeCommentObject(reply),
                ),
            );
        }

        return serialized;
    };

    private _serializeComment = async (comment: HydratedDocument<IComment>) => {
        return this._serializeCommentObject(comment.toObject());
    };

    createComment = async (req: Request, res: Response, next: NextFunction) => {
        const { content, onModel } = req.body;
        const { folderId } = req;
        const { postId, commentId } = req.params as {
            postId: string;
            commentId?: string;
        };
        const files = Array.isArray(req.files) ? req.files : [];

        let doc: HydratedDocument<IComment | IPost> | null = null;
        if (onModel === OnModelEnum.Comment && commentId) {
            const comment = await this._commentRepo.findOne({
                filter: {
                    _id: new Types.ObjectId(commentId),
                    refId: new Types.ObjectId(postId),
                },
                options: {
                    populate: [
                        {
                            path: "refId",
                            match: {
                                _id: new Types.ObjectId(postId),
                                $or: [...PostAvaliability(req)],
                                allowComment: AllowEnum.allow,
                            },
                        },
                    ],
                },
            });
            if (!comment?.refId) {
                throw new AppError(
                    "comment not found or you don't have access to it",
                    404,
                );
            }
            doc = comment;
        } else if (onModel === OnModelEnum.Post && !commentId) {
            const post = await this._postRepo.findOne({
                filter: {
                    _id: new Types.ObjectId(postId),
                    $or: [...PostAvaliability(req)],
                    allowComment: AllowEnum.allow,
                },
            });
            if (!post) {
                throw new AppError(
                    "post not found or you don't have access to it",
                    404,
                );
            }
            doc = post;
        } else {
            throw new AppError("invalid onModel or commentId", 400);
        }

        const attachmentKeys = files.length
            ? await this._r2.uploadFiles({
                  path: `social-app/${String(req.user._id)}/comments/${folderId}`,
                  files,
                  store_type: StoreEnum.memory,
              })
            : [];

        let comment: HydratedDocument<IComment> | undefined;
        try {
            [comment] = await this._commentRepo.create({
                content,
                refId: doc._id,
                onModel,
                createdBy: req.user._id,
                folderId: folderId,
                attachments: attachmentKeys,
            });
        } catch (error) {
            await this._deleteKeys(attachmentKeys);
            throw error;
        }

        if (!comment) {
            await this._deleteKeys(attachmentKeys);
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

        res.locals.data = await this._serializeComment(comment);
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

        const data = await Promise.all(
            comments.data.map((comment) => this._serializeComment(comment)),
        );

        res.locals.data = { ...comments, data };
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

        const data = await Promise.all(
            comments.data.map((comment) => this._serializeComment(comment)),
        );

        res.locals.data = { ...comments, data };
        res.locals.statusCode = 200;
        next();
    };

    getCommentById = async (
        req: Request,
        res: Response,
        next: NextFunction,
    ) => {
        res.locals.data = await this._serializeComment(req.comment);
        res.locals.statusCode = 200;
        next();
    };

    updateComment = async (req: Request, res: Response, next: NextFunction) => {
        const comment = req.comment;
        const files = Array.isArray(req.files) ? req.files : [];

        assertCommentOwner(comment, req.user._id);

        const { content, removeFiles } = req.body;
        const requestedRemovals: string[] = Array.isArray(removeFiles)
            ? removeFiles.filter((key): key is string => typeof key === "string")
            : [];
        const keysToRemove = [...new Set(requestedRemovals)];

        if (keysToRemove.some((key) => !comment.attachments.includes(key))) {
            throw new AppError("some files not exist on comment", 400);
        }

        const nextAttachmentsCount =
            comment.attachments.length - keysToRemove.length + files.length;
        if (nextAttachmentsCount > MAX_COMMENT_ATTACHMENTS) {
            throw new AppError(
                "comment can have at most 5 attachments",
                400,
            );
        }

        const nextContent = content === undefined ? comment.content : content;
        if (!nextContent?.trim() && nextAttachmentsCount === 0) {
            throw new AppError(
                "content or at least one attachment is required",
                400,
            );
        }

        const newKeys = files.length
            ? await this._r2.uploadFiles({
                  path: `social-app/${String(req.user._id)}/comments/${req.folderId || comment.folderId || comment._id}`,
                  files,
                  store_type: StoreEnum.memory,
              })
            : [];

        comment.attachments = [
            ...comment.attachments.filter((key) => !keysToRemove.includes(key)),
            ...newKeys,
        ];
        if (content !== undefined) comment.content = content;

        try {
            await comment.save();
        } catch (error) {
            await this._deleteKeys(newKeys);
            throw error;
        }

        await this._deleteKeys(keysToRemove);

        res.locals.data = await this._serializeComment(comment);
        res.locals.statusCode = 200;
        next();
    };

    deleteComment = async (req: Request, res: Response, next: NextFunction) => {
        const comment = req.comment;
        await assertCanDeleteComment(comment, req.user._id);

        const replies = await this._commentRepo.find({
            filter: { refId: comment._id, onModel: OnModelEnum.Comment },
        });
        const attachmentKeys = [
            ...new Set([
                ...comment.attachments,
                ...replies.flatMap((reply) => reply.attachments),
            ]),
        ];

        const { deletedCount } = await this._commentRepo.deleteOne({
            filter: { _id: comment._id },
        });
        if (!deletedCount) throw new AppError("failed to delete comment", 500);

        if (replies.length) {
            await this._commentRepo.deleteMany({
                filter: { refId: comment._id, onModel: OnModelEnum.Comment },
            });
        }

        await this._deleteKeys(attachmentKeys);

        res.locals.data = {
            ...comment.toObject(),
            attachments: [],
            attachmentKeys,
        };
        res.locals.message = "comment deleted successfully";
        res.locals.statusCode = 200;
        next();
    };
}

export default new CommentService();
