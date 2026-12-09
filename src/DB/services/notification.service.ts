import { App, cert, initializeApp, ServiceAccount } from "firebase-admin";
import { getMessaging } from "firebase-admin/messaging";
import { Types } from "mongoose";
import serviceAccount from "../../config/social-app-f8db4-firebase-adminsdk-fbsvc-2c16d02af1.json";
import { AppError } from "../../common/utils/globalErrorHandling.js";
import RedisService from "../connectRedis.js";
import { IAlert } from "../models/alert.model.js";
import { AlertRepository } from "../repositories/alert.repository.js";

export interface NotifyInput {
    recipient_id: Types.ObjectId;
    sender_id: Types.ObjectId;
    type: string;
    target_id: Types.ObjectId;
    data: { title: string; body: string };
    tokens?: string[];
}

class NotificationService {
    private client: App;
    private readonly alertRepo = new AlertRepository();
    constructor() {
        this.client = initializeApp({
            credential: cert(serviceAccount as ServiceAccount),
        });
    }

    async notify({
        recipient_id,
        sender_id,
        type,
        target_id,
        data,
        tokens,
    }: NotifyInput): Promise<IAlert> {
        const [alert] = await this.alertRepo.create({
            recipient_id,
            sender_id,
            type,
            target_id,
        });

        if (!alert) throw new AppError("failed to create alert", 500);

        const pushTokens =
            tokens ?? (await RedisService.getFCMs(recipient_id));

        if (pushTokens.length) {
            await this.sendNotifications({ tokens: pushTokens, data });
        }

        return alert;
    }

    async sendNotification({
        token,
        data,
    }: {
        token: string;
        data: { title: string; body: string };
    }) {
        return await getMessaging(this.client).send({
            token,
            data,
        });
    }
    async sendNotifications({
        tokens,
        data,
    }: {
        tokens: string[];
        data: { title: string; body: string };
    }) {
        return await getMessaging(this.client).sendEachForMulticast({
            tokens,
            data,
        });
    }
}
export default new NotificationService();
