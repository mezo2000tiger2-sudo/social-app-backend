import { Router } from "express";
import { authentication } from "../../../common/middleware/authentecation.js";
import { Validation } from "../../../common/middleware/validation.js";
import { GlobalSuccessResponse } from "../../../common/middleware/successResponse.js";
import CS from "./comment.service.js";
import { setComment } from "./comment.helper.js";
import {
    createCommentSchema,
    deleteCommentSchema,
    getCommentSchema,
    getPostCommentsSchema,
    updateCommentSchema,
} from "./comment.validation.js";

const commentRoute = Router();

commentRoute.post(
    "/create-comment/:postId",
    authentication,
    Validation(createCommentSchema),
    CS.createComment,
    GlobalSuccessResponse,
);

commentRoute.get(
    "/post-comments/:postId",
    authentication,
    Validation(getPostCommentsSchema),
    CS.getPostComments,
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
    Validation(updateCommentSchema),
    setComment,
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
