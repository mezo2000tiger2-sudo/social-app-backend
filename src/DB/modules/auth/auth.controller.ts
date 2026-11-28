import { NextFunction, Request, Response, Router } from "express";
import AS from "./auth.service.js";
import { Validation } from "../../../common/middleware/validation.js";
import { GlobalSuccessResponse } from "../../../common/middleware/successResponse.js";
import {
    confirmEmailSchema,
    logoutSchema,
    refreshToeknSchema,
    resendOtpSchema,
    resetPasswordSchema,
    signInSchema,
    signUpSchema,
    signUpWithGmailSchema,
} from "./auth.validation.js";
import { authentication } from "../../../common/middleware/authentecation.js";
import { AppError } from "../../../common/utils/globalErrorHandling.js";
import RedisService from "../../connectRedis.js";

const authRoute = Router();

authRoute.post(
    "/signup",
    Validation(signUpSchema),
    AS.siginUp,
    GlobalSuccessResponse,
);
authRoute.post(
    "/signup/gmail",
    Validation(signUpWithGmailSchema),
    AS.signUpWithGmail,
    GlobalSuccessResponse,
);
authRoute.post(
    "/signin",
    Validation(signInSchema),
    AS.signIn,
    GlobalSuccessResponse,
);
authRoute.post(
    "/refresh-token",
    Validation(refreshToeknSchema),
    AS.refreshToken,
    GlobalSuccessResponse,
);
authRoute.post(
    "/confirm-email",
    Validation(confirmEmailSchema),
    AS.confrimEmail,
    GlobalSuccessResponse,
);
authRoute.post(
    "/resend-otp",
    Validation(resendOtpSchema),
    AS.resendOtp,
    GlobalSuccessResponse,
);
authRoute.post(
    "/logout",
    authentication,
    Validation(logoutSchema),
    AS.logout,
    GlobalSuccessResponse,
);
authRoute.post(
    "/forget-password",
    Validation(resendOtpSchema),
    AS.forgetPassword,
    GlobalSuccessResponse,
);
authRoute.post(
    "/reset-password",
    Validation(resetPasswordSchema),
    AS.resetPassword,
    GlobalSuccessResponse,
);
authRoute.post(
    "/fcm-token",
    authentication,
    async (req: Request, res: Response, next: NextFunction) => {
        const { token } = req.body;
        if (typeof token !== "string" || !token.trim()) {
            throw new AppError("token is required", 400);
        }

        await RedisService.addFCM({
            userId: req.user._id,
            FCMToken: token,
        });

        res.locals.message = "device registered";
        res.locals.statusCode = 200;
        next();
    },
    GlobalSuccessResponse,
);
export default authRoute;
