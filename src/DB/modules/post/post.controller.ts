import { Router } from "express";
import PS from "./post.service.js";
import { authentication } from "../../../common/middleware/authentecation.js";
import { multerCloudinary } from "../../../common/middleware/multer.cloudinary.js";
import { MulterEnum } from "../../../common/enum/multer.enum.js";
import { Validation } from "../../../common/middleware/validation.js";
import { setFolderId } from "../../../common/middleware/setFolderId.js";
import { GlobalSuccessResponse } from "../../../common/middleware/successResponse.js";
import {
    createPostSchema,
    deletePostSchema,
    getMyPostSchema,
    getMyPostsSchema,
    getPostSchema,
    getUserPostsSchema,
    likePostSchema,
    updatePostSchema,
} from "./post.validation.js";
import { setPostFolderId } from "./post.helper.js";
import commentRoute from "../comment/comment.controller.js";

const postRoute = Router();

postRoute.use('/:postId/comments',commentRoute)

postRoute.post('/create-post',
    authentication,
    setFolderId,
    multerCloudinary({
            customStorage: (req) => `${String(req.user?._id)}/posts/${req.folderId}`,
            customTypes: MulterEnum.image,
        }).array("attachments",5),
        Validation(createPostSchema),
    PS.createPost,GlobalSuccessResponse)
postRoute.put('/update-post/:postId',
    authentication,
    setPostFolderId,
    multerCloudinary({
            customStorage: (req) => `${String(req.user?._id)}/posts/${req.folderId}`,
            customTypes: MulterEnum.image,
        }).array("attachments",5),
        Validation(updatePostSchema),
    PS.updatePost,GlobalSuccessResponse)

postRoute.get(
    "/posts",
    authentication,
    Validation(getMyPostsSchema),
    PS.getPosts,
    GlobalSuccessResponse,
);

postRoute.get(
    "/post/:postId",
    authentication,
    Validation(getPostSchema),
    PS.getPost,
    GlobalSuccessResponse,
);

postRoute.delete(
    "/delete-post/:postId",
    authentication,
    setPostFolderId,
    Validation(deletePostSchema),
    PS.deletePost,
    GlobalSuccessResponse,
);
postRoute.post(
    "/like/:postId",
    authentication,
    setPostFolderId,
    Validation(likePostSchema),
    PS.likePost,
    GlobalSuccessResponse,
);

export default postRoute;
