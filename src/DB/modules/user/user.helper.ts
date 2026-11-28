
import RedisService from "../../connectRedis.js";
import { UserRepository } from "../../repositories/user.repository.js";
import { generat_otp, sendEmail } from "../../../common/utils/sendEmail.js";
import { Hash } from "../../../common/security/hash.js";
import { eventEmitter } from "../../../common/utils/events.js";
import { emailTemplate } from "../../../common/utils/email.template.js";
import { AppError } from "../../../common/utils/globalErrorHandling.js";

export async function SendEmailOtp({
    email,
    isConfirmed,
    subject,
}: {
    email: string;
    isConfirmed: boolean;
    subject: string;
}): Promise<void> {
    const userRepo = new UserRepository();

    const settled = await Promise.allSettled([
        RedisService.getTTL({ key: `otp::block::${email}` }),
        RedisService.getTTL({ key: `otp::${email}` }),
        RedisService.getValue({ key: `otp::max::${email}` }),
        userRepo.findOne({
            filter: {
                email,
                isConfirmed: { $exists: isConfirmed },
            },
        }),
    ]);

    const [blockedTTLResult, otpTTLResult, otpMaxResult, userResult] = settled;

    if (blockedTTLResult.status === "rejected") throw blockedTTLResult.reason;
    if (otpTTLResult.status === "rejected") throw otpTTLResult.reason;
    if (otpMaxResult.status === "rejected") throw otpMaxResult.reason;
    if (userResult.status === "rejected") throw userResult.reason;

    const isBlocked_ttl = blockedTTLResult.value; 
    const otpTTl = otpTTLResult.value; 
    const otpMax = otpMaxResult.value; 
    const user = userResult.value;

    if (isBlocked_ttl === -1) {
        throw new AppError("you are blocked", 403);
    }
    if (isBlocked_ttl >= 0) {
        throw new AppError(
            `you are blocked , you can retry after ${isBlocked_ttl}`,
            429,
            `${isBlocked_ttl}`,
        );
    }

    if (otpTTl === -1) {
        throw new AppError("an active otp has no expiration", 500);
    }
    if (otpTTl > 0) {
        throw new AppError(`you can send otp after ${otpTTl}`, 429, otpTTl);
    }

    if (Number(otpMax) >= 3) {
        await RedisService.setValue({
            key: `otp::block::${email}`,
            value: "1",
            ttl: 60 * 10,
        });
        throw new AppError("you have reached your maximum number of tries", 429);
    }

    if (!user) {
        throw new AppError("user not exist or already confirmed", 404);
    }

    const otp = generat_otp();
    const otpHash = Hash(otp);

    if (otpMax === null) {
        await RedisService.setValue({
            key: `otp::max::${email}`,
            value: 0,
            ttl: 60 * 10,
        });
    }

    await RedisService.setValue({
        key: `otp::${email}`,
        value: otpHash,
        ttl: 60 * 2,
    });

    await RedisService.incr(`otp::max::${email}`);

    eventEmitter.emit("Confirm_email", () => {
        return sendEmail({
            subject,
            to: email,
            html: emailTemplate(Number(otp)),
        });
    });
}
