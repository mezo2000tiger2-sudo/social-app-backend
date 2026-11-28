import { Router } from "express";
import US from "./user.service.js";
import { Validation } from "../../../common/middleware/validation.js";
import { GlobalSuccessResponse } from "../../../common/middleware/successResponse.js";
import { authentication } from "../../../common/middleware/authentecation.js";
import { multerCloudinary } from "../../../common/middleware/multer.cloudinary.js";
import { MulterEnum } from "../../../common/enum/multer.enum.js";
import {
    searchUsersSchema,
    updatePasswordSchema,
    updateProfileSchema,
} from "./user.validation.js";

const userRoute = Router();

userRoute.get("/profile", authentication, US.getProfile, GlobalSuccessResponse);

userRoute.patch(
    "/profile",
    authentication,
    multerCloudinary({
        customStorage: "avatars",
        customTypes: MulterEnum.image,
    }).single("profileImage"),
    Validation(updateProfileSchema),
    US.updateProfile,
    GlobalSuccessResponse,
);

userRoute.get("/search", authentication, Validation(searchUsersSchema), US.searchUsers, GlobalSuccessResponse);

userRoute.patch("/password", authentication, Validation(updatePasswordSchema), US.updatePassword, GlobalSuccessResponse);

export default userRoute;
