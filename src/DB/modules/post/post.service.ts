import { NextFunction, Request, Response } from "express";
import { HydratedDocument, Types } from "mongoose";
import { AppError } from "../../../common/utils/globalErrorHandling.js";
import { PostsRepository } from "../../repositories/posts.repository.js";
import { UserRepository } from "../../repositories/user.repository.js";
import R2Service from "../../services/r2.service.js";
import { StoreEnum } from "../../../common/enum/multer.enum.js";
import { getPreSignedUrls } from "../../../common/utils/r2.js";
import notificationService from "../../services/notification.service.js";
import { PostAvaliability } from "../../../common/utils/post.avaliability.js";
import { IPost } from "../../models/post.model.js";

class PostService {
    private readonly _postRepo = new PostsRepository();
    private readonly _userRepo = new UserRepository();
    private readonly _r2 = new R2Service();

    private _serializePost = async (post: HydratedDocument<IPost>) => {
        const attachmentKeys = [...post.attachments];
        const attachments = await getPreSignedUrls(attachmentKeys);

        return {
            ...post.toObject(),
            attachments,
            attachmentKeys,
        };
    };

    createPost = async (req: Request, res: Response, next: NextFunction) => {
        const { content, tags, allowComment, availability } = req.body;

        let mentions: Types.ObjectId[] = [];
        if (tags?.length) {
            const users = await this._userRepo.find({
                filter: {
                    _id: { $in: tags },
                },
            });
            if (users.length !== tags.length) {
                throw new AppError("some id tags not exist");
            }
            for (const user of users) {
                if (user._id.toString() == req.user._id.toString())
                    throw new AppError("you can't tag your self");
                mentions.push(user._id);
            }
        }

        const { folderId } = req;
        const files = Array.isArray(req.files) ? req.files : [];
        const attachmentKeys = files.length
            ? await this._r2.uploadFiles({
                  path: `social-app/${String(req.user._id)}/posts/${folderId}`,
                  files,
                  store_type: StoreEnum.memory,
              })
            : [];

        const [createdPost] = await this._postRepo
            .create({
                content,
                allowComment,
                availability,
                tags: mentions,
                createdBy: req.user._id,
                folderId,
                attachments: attachmentKeys,
            })
            .catch(async (error) => {
                if (attachmentKeys.length) {
                    await this._r2
                        .deleteFiles(attachmentKeys)
                        .catch((cleanupError) =>
                            console.error(
                                "failed to clean up R2 uploads",
                                cleanupError,
                            ),
                        );
                }
                throw error;
            });

        if (!createdPost) {
            if (attachmentKeys.length) {
                await this._r2
                    .deleteFiles(attachmentKeys)
                    .catch((cleanupError) =>
                        console.error(
                            "failed to clean up R2 uploads",
                            cleanupError,
                        ),
                    );
            }
            throw new AppError("failed to create");
        }

        if (mentions.length) {
            await Promise.all(
                mentions.map((recipient_id) =>
                    notificationService.notify({
                        recipient_id,
                        sender_id: req.user._id,
                        type: "post_tag",
                        target_id: createdPost._id,
                        data: {
                            title: `${req.user.fName} taged you on post`,
                            body: "you have new tag on post",
                        },
                    }),
                ),
            );
        }

        res.locals.data = await this._serializePost(createdPost);
        res.locals.statusCode = 201;
        next();
    };

    updatePost = async (req: Request, res: Response, next: NextFunction) => {
        const {
            content,
            tags,
            allowComment,
            availability,
            removeTags,
            removeFiles,
        } = req.body;

        const post = req.post;
        const files = Array.isArray(req.files) ? req.files : [];
        const requestedRemovals: string[] = Array.isArray(removeFiles)
            ? removeFiles.filter(
                  (key): key is string => typeof key === "string",
              )
            : [];
        const keysToRemove = [...new Set(requestedRemovals)];

        if (keysToRemove.some((key) => !post.attachments.includes(key))) {
            throw new AppError("some files not exist on post", 400);
        }

        if (post.attachments.length - keysToRemove.length + files.length > 5) {
            throw new AppError("post can have at most 5 attachments", 400);
        }

        const originallyTagged = new Set(
            (post.tags ?? []).map((tag) => tag.toString()),
        );
        const updatedTages = new Set(originallyTagged);

        removeTags?.forEach((tag: string) =>
            updatedTages.delete(tag.toString()),
        );

        const newlyTaggedRecipients: Types.ObjectId[] = [];
        if (tags?.length) {
            const users = await this._userRepo.find({
                filter: {
                    _id: { $in: tags },
                },
            });
            if (users.length !== tags.length) {
                throw new AppError("some id tags not exist");
            }
            for (const user of users) {
                if (user._id.toString() == req.user._id.toString())
                    throw new AppError("you can't tag your self");
                if (!originallyTagged.has(user._id.toString())) {
                    newlyTaggedRecipients.push(user._id);
                }
                updatedTages.add(user._id.toString());
            }
        }

        const newKeys = files.length
            ? await this._r2.uploadFiles({
                  path: `social-app/${String(req.user._id)}/posts/${post.folderId || req.folderId}`,
                  files,
                  store_type: StoreEnum.memory,
              })
            : [];

        post.attachments = [
            ...post.attachments.filter((key) => !keysToRemove.includes(key)),
            ...newKeys,
        ];
        post.tags = [...updatedTages].map((tag) =>
            Types.ObjectId.createFromHexString(tag),
        );
        if (availability != undefined) post.availability = availability;
        if (allowComment != undefined) post.allowComment = allowComment;
        if (content != undefined) post.content = content;

        try {
            await post.save();
        } catch (error) {
            if (newKeys.length) {
                await this._r2
                    .deleteFiles(newKeys)
                    .catch((cleanupError) =>
                        console.error(
                            "failed to clean up R2 uploads",
                            cleanupError,
                        ),
                    );
            }
            throw error;
        }

        if (keysToRemove.length) {
            await this._r2
                .deleteFiles(keysToRemove)
                .catch((cleanupError) =>
                    console.error(
                        "failed to delete removed R2 files",
                        cleanupError,
                    ),
                );
        }

        if (newlyTaggedRecipients.length) {
            await Promise.all(
                newlyTaggedRecipients.map((recipient_id) =>
                    notificationService.notify({
                        recipient_id,
                        sender_id: req.user._id,
                        type: "post_tag",
                        target_id: post._id,
                        data: {
                            title: `${req.user.fName} taged you on post`,
                            body: "you have new tag on an updated post",
                        },
                    }),
                ),
            );
        }

        res.locals.data = await this._serializePost(post);
        res.locals.statusCode = 200;
        next();
    };

    getPosts = async (req: Request, res: Response, next: NextFunction) => {
        let { page = 1, limit = 10 } = req.query;
        const { data, meta } = await this._postRepo.paginate({
            page:
                typeof page === "string" || typeof page === "number" ? page : 1,
            limit:
                typeof limit === "string" || typeof limit === "number"
                    ? limit
                    : 10,
            search: {
                $or: [...PostAvaliability(req)],
            },
            sort: { createdAt: -1 } as unknown as string,
        });

        const posts = await Promise.all(
            data.map((post) => this._serializePost(post)),
        );

        res.locals.data = { posts };
        res.locals.meta = meta;
        res.locals.statusCode = 200;
        next();
    };

    getPost = async (req: Request, res: Response, next: NextFunction) => {
        const { postId } = req.params;
        if (typeof postId !== "string") {
            throw new AppError("invalid post id", 400);
        }
        const post = await this._postRepo.findOne({
            filter: {
                _id: postId,
                $or: [...PostAvaliability(req)],
            },
        });
        if (!post) {
            throw new AppError("post not found", 404);
        }

        res.locals.data = await this._serializePost(post);
        res.locals.statusCode = 200;
        next();
    };

    deletePost = async (req: Request, res: Response, next: NextFunction) => {
        const post = req.post;
        const attachmentKeys = [...post.attachments];

        const { deletedCount } = await this._postRepo.deleteOne({
            filter: { _id: post._id },
        });
        if (!deletedCount) {
            throw new AppError("failed to delete post", 500);
        }

        if (attachmentKeys.length) {
            await this._r2
                .deleteFiles(attachmentKeys)
                .catch((cleanupError) =>
                    console.error("failed to delete R2 files", cleanupError),
                );
        }

        res.locals.data = {
            ...post.toObject(),
            attachments: [],
            attachmentKeys,
        };
        res.locals.message = "post deleted successfully";
        res.locals.statusCode = 200;
        next();
    };

    likePost = async (req: Request, res: Response, next: NextFunction) => {
        const { postId } = req.params;

        const post = await this._postRepo.findOne({
            filter: {
                _id: postId,
                $or: [...PostAvaliability(req)],
            },
        });
        if (!post) {
            throw new AppError("post not found", 404);
        }

        const isLike = post.likes?.some(
            (id) => id.toString() === req.user._id.toString(),
        );

        const updateQuery = isLike
            ? { $pull: { likes: req.user._id } }
            : { $addToSet: { likes: req.user._id } };
        const postUpdated = await this._postRepo.findOneAndUpdate({
            filter: {
                _id: postId,
                $or: [...PostAvaliability(req)],
                likes: isLike
                    ? { $in: [req.user._id] }
                    : { $nin: [req.user._id] },
            },
            update: updateQuery,
            options: { new: true },
        });

        if (!postUpdated) {
            throw new AppError("failed to update like", 409);
        }

        if (!isLike) {
            await notificationService
                .notify({
                    recipient_id: postUpdated.createdBy,
                    sender_id: req.user._id,
                    type: "post_like",
                    target_id: postUpdated._id,
                    data: {
                        title: `${req.user.fName} liked your post`,
                        body: `${req.user.fName} liked your post`,
                    },
                })
                .catch((error) =>
                    console.error("failed to send like notification", error),
                );
        }

        res.locals.data = await this._serializePost(postUpdated);
        res.locals.statusCode = 200;
        next();
    };
}

export default new PostService();
