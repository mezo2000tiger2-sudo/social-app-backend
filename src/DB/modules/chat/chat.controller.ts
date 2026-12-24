import { Router } from "express";
import CS from "./chat.service.js";
import { authentication } from "../../../common/middleware/authentecation.js";
import multerCloud from "../../../common/middleware/multer.cloud.js";
import { Validation } from "../../../common/middleware/validation.js";
import { setFolderId } from "../../../common/middleware/setFolderId.js";
import { GlobalSuccessResponse } from "../../../common/middleware/successResponse.js";

const chatRoute = Router();
chatRoute.get('/:userId',authentication,CS.getChat,GlobalSuccessResponse)


export default chatRoute;
