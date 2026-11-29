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
    getMyPostSchema,
    getMyPostsSchema,
    getPostSchema,
    getUserPostsSchema,
} from "./post.validation.js";

const postRoute = Router();

postRoute.post('/create-post',
    authentication,
    setFolderId,
    multerCloudinary({
            customStorage: (req) => `${String(req.user?._id)}/posts/${req.folderId}`,
            customTypes: MulterEnum.image,
        }).array("attachments",5),
        Validation(createPostSchema),
    PS.createrPost,GlobalSuccessResponse)

postRoute.get(
    "/my-posts",
    authentication,
    Validation(getMyPostsSchema),
    PS.getMyPosts,
    GlobalSuccessResponse,
);

postRoute.get(
    "/user/:userId",
    authentication,
    Validation(getUserPostsSchema),
    PS.getUserPosts,
    GlobalSuccessResponse,
);

postRoute.get(
    "/my-posts/:postId",
    authentication,
    Validation(getMyPostSchema),
    PS.getMyPost,
    GlobalSuccessResponse,
);

postRoute.get(
    "/:postId",
    authentication,
    Validation(getPostSchema),
    PS.getPost,
    GlobalSuccessResponse,
);

export default postRoute;
