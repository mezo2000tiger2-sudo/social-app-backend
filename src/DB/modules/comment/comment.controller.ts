import { Router } from "express";
import { authentication } from "../../../common/middleware/authentecation.js";
import { Validation } from "../../../common/middleware/validation.js";
import { GlobalSuccessResponse } from "../../../common/middleware/successResponse.js";
import { multerCloudinary } from "../../../common/middleware/multer.cloudinary.js";
import { MulterEnum } from "../../../common/enum/multer.enum.js";
import { setFolderId } from "../../../common/middleware/setFolderId.js";
import CS from "./comment.service.js";
import { setComment, setCommentFolderId } from "./comment.helper.js";
import {
    createCommentSchema,
    deleteCommentSchema,
    getCommentSchema,
    getCommentsRepliesSchema,
    getPostCommentsSchema,
    updateCommentSchema,
} from "./comment.validation.js";

const commentRoute = Router({mergeParams:true});

const commentUploads = multerCloudinary({
    customStorage: (req) => `${String(req.user?._id)}/comments/${req.folderId}`,
    customTypes: MulterEnum.image,
});

commentRoute.post(
    "/",
    authentication,
    setFolderId,
    commentUploads.array("attachments", 5),
    Validation(createCommentSchema),
    CS.createComment,
    GlobalSuccessResponse,
);
commentRoute.post(
    "/:commentId/reply",
    authentication,
    setCommentFolderId,
    commentUploads.array("attachments", 5),
    Validation(createCommentSchema),
    CS.createComment,
    GlobalSuccessResponse,
);

commentRoute.get(
    "/post-comments/",
    authentication,
    Validation(getPostCommentsSchema),
    CS.getPostComments,
    GlobalSuccessResponse,
);

commentRoute.get(
    "/comments-replies/",
    authentication,
    Validation(getCommentsRepliesSchema),
    CS.getCommentsReplies,
    GlobalSuccessResponse,
);

commentRoute.get(
    "/comment/:commentId",
    authentication,
    Validation(getCommentSchema),
    setComment,
    CS.getCommentById,
    GlobalSuccessResponse,
);

commentRoute.put(
    "/update-comment/:commentId",
    authentication,
    setCommentFolderId,
    commentUploads.array("attachments", 5),
    Validation(updateCommentSchema),
    CS.updateComment,
    GlobalSuccessResponse,
);

commentRoute.delete(
    "/delete-comment/:commentId",
    authentication,
    Validation(deleteCommentSchema),
    setComment,
    CS.deleteComment,
    GlobalSuccessResponse,
);

export default commentRoute;
