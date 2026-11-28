import { Router } from "express";
import PS from "./post.service.js";
import { authentication } from "../../../common/middleware/authentecation.js";
import { multerCloudinary } from "../../../common/middleware/multer.cloudinary.js";
import { MulterEnum } from "../../../common/enum/multer.enum.js";
import { Validation } from "../../../common/middleware/validation.js";
import { setFolderId } from "../../../common/middleware/setFolderId.js";
import { createPostSchema } from "./post.validation.js";

const postRoute = Router();

postRoute.post('/create-post',
    authentication,
    setFolderId,
    multerCloudinary({
            customStorage: (req) => `${String(req.user?._id)}/posts/${req.folderId}`,
            customTypes: MulterEnum.image,
        }).array("attachments",5),
        Validation(createPostSchema),
    PS.createrPost)

export default postRoute;
