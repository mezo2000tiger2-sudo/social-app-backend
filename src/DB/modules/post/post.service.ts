import { NextFunction, Request, Response } from "express";
import { AppError } from "../../../common/utils/globalErrorHandling.js";
import { PostsRepository } from "../../repositories/posts.repository.js";
import { UserRepository } from "../../repositories/user.repository.js";
import { Types } from "mongoose";
import cloudinary from "../../../common/utils/cloudinary.js";
import notificationService from "../../services/notification.service.js";
import { PostAvaliability } from "../../../common/utils/post.avaliability.js";

class PostService {
    private readonly _postRepo = new PostsRepository();
    private readonly _userRepo = new UserRepository();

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
        const attachments = (Array.isArray(req.files) ? req.files : []).map(
            (file) => ({
                url: file.path,
                publicId: file.filename,
            }),
        );
        const post = await this._postRepo.create({
            content,
            allowComment,
            availability,
            tags: mentions,
            createdBy: req.user._id,
            folderId,
            attachments,
        });
        if (!post) {
            await Promise.all(
                (Array.isArray(req.files) ? req.files : []).map((file) =>
                    cloudinary.uploader.destroy(file.filename, {
                        resource_type: file.resource_type ?? "image",
                    }),
                ),
            );
            throw new AppError("failed to create");
        }
        const createdPostId = (
            post[0] as { _id?: Types.ObjectId } | undefined
        )?._id;

        if (createdPostId && mentions.length) {
            await Promise.all(
                mentions.map((recipient_id) =>
                    notificationService.notify({
                        recipient_id,
                        sender_id: req.user._id,
                        type: "post_tag",
                        target_id: createdPostId,
                        data: {
                            title: `${req.user.fName} taged you on post`,
                            body: "you have new tag on post",
                        },
                    }),
                ),
            );
        }
        res.locals.data = post;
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
        type FileType = { url: string; publicId: string };
        const post = req.post;
        if (removeFiles?.length) {
            const validaeFiles = removeFiles((file: FileType) => {
                return !post.attachments.includes(file);
            });
            if (validaeFiles.length)
                throw new AppError("some files not exist on post", 400);

            await Promise.all(
                validaeFiles.map((file: FileType) =>
                    cloudinary.uploader.destroy(file.publicId, {
                        resource_type: "image",
                    }),
                ),
            );
            post.attachments = post.attachments.filter((key: FileType) => {
                return !removeFiles.includes(key);
            });
        }

        if (req.files?.length) {
            post.attachments.push(
                ...(Array.isArray(req.files) ? req.files : []).map((file) => ({
                    url: file.path,
                    publicId: file.filename,
                })),
            );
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

        post.tags = [...updatedTages].map((tag) =>
            Types.ObjectId.createFromHexString(tag),
        );
        if (availability != undefined) post.availability = availability;
        if (allowComment != undefined) post.allowComment = allowComment;
        if (content != undefined) post.content = content;

        await post.save();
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

        res.locals.data = post;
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

        res.locals.data = { posts: data };
        res.locals.meta = meta;
        res.locals.statusCode = 200;
        next();
    };

    getPost = async (req: Request, res: Response, next: NextFunction) => {
        const { postId } = req.params;
        if (typeof postId !== "string") {
            throw new AppError("invalid post id", 400);
        }
        const post = this._postRepo.findOne({
            filter: {
                _id: postId,
                $or: [...PostAvaliability(req)],
            },
        });
        if (!post) {
            throw new AppError("post not found", 404);
        }

        res.locals.data = post;
        res.locals.statusCode = 200;
        next();
    };

    deletePost = async (req: Request, res: Response, next: NextFunction) => {
        const post = req.post;

        await Promise.all(
            post.attachments.map((attachment) =>
                cloudinary.uploader.destroy(attachment.publicId, {
                    resource_type: "image",
                }),
            ),
        );

        const { deletedCount } = await this._postRepo.deleteOne({
            filter: { _id: post._id },
        });
        if (!deletedCount) {
            throw new AppError("failed to delete post", 500);
        }

        res.locals.data = post;
        res.locals.message = "post deleted successfully";
        res.locals.statusCode = 200;
        next();
    };
    likePost = async (req: Request, res: Response, next: NextFunction) => {
        const { postId } = req.params;

        const post = await this._postRepo.findOne({
            filter: {
                _id: postId,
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
                likes: { $in: [req.user._id] },
            },
            update: updateQuery,
        });
        if (post) {
            if (
                !isLike &&
                post.createdBy.toString() !== req.user._id.toString()
            ) {
                await notificationService.notify({
                    recipient_id: post.createdBy,
                    sender_id: req.user._id,
                    type: "post_like",
                    target_id: post._id,
                    data: {
                        title: `${req.user.fName} liked your post`,
                        body: `${req.user.fName} liked your post`,
                    },
                });
            }

            res.locals.data = postUpdated;
            res.locals.statusCode = 200;
            next();
        }
    };
}

export default new PostService();
