import { NextFunction, Request, Response } from "express";
import { AppError } from "../../../common/utils/globalErrorHandling.js";
import { PostsRepository } from "../../repositories/posts.repository.js";
import { UserRepository } from "../../repositories/user.repository.js";
import RedisService from "../../connectRedis.js";
import { Types } from "mongoose";
import cloudinary from "../../../common/utils/cloudinary.js";
import notificationService from "../../services/notification.service.js";
import { findPostById, findPostsByUser } from "./post.helper.js";

class PostService {
    private readonly _postRepo = new PostsRepository();
    private readonly _userRepo = new UserRepository();

    createrPost = async (req: Request, res: Response, next: NextFunction) => {
        const { content, tags, allowComment, availability } = req.body;

        let fcmTokens: string[] = [];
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
                if (user._id.toString() == req.user._id.toString()) throw new AppError("you can't tag your self");
                const tokens = await RedisService.getFCMs(user._id);
                fcmTokens.push(...tokens);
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
        if (fcmTokens?.length) {
            await notificationService.sendNotifications({
                tokens: fcmTokens,
                data: {
                    title: `${req.user.fName} taged you on post`,
                    body: "you have new tag on post",
                },
            });
        }
        res.locals.data = post;
        res.locals.statusCode = 201;
        next();
    };

    getMyPosts = async (req: Request, res: Response, next: NextFunction) => {
        const posts = await findPostsByUser(req.user._id, req.query, false);

        res.locals.data = posts;
        res.locals.statusCode = 200;
        next();
    };

    getUserPosts = async (req: Request, res: Response, next: NextFunction) => {
        const { userId } = req.params;
        if (typeof userId !== "string") {
            throw new AppError("invalid user id", 400);
        }
        const posts = await findPostsByUser(userId, req.query, true);

        res.locals.data = posts;
        res.locals.statusCode = 200;
        next();
    };

    getMyPost = async (req: Request, res: Response, next: NextFunction) => {
        const { postId } = req.params;
        if (typeof postId !== "string") {
            throw new AppError("invalid post id", 400);
        }
        const post = await findPostById(postId, { ownerId: req.user._id });
        if (!post) {
            throw new AppError("post not found", 404);
        }

        res.locals.data = post;
        res.locals.statusCode = 200;
        next();
    };

    getPost = async (req: Request, res: Response, next: NextFunction) => {
        const { postId } = req.params;
        if (typeof postId !== "string") {
            throw new AppError("invalid post id", 400);
        }
        const post = await findPostById(postId, { onlyPublic: true });
        if (!post) {
            throw new AppError("post not found", 404);
        }

        res.locals.data = post;
        res.locals.statusCode = 200;
        next();
    };
}

export default new PostService();
