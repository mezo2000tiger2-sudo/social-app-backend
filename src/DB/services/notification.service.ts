import { App, cert, initializeApp, ServiceAccount } from "firebase-admin";
import { getMessaging } from "firebase-admin/messaging";
import serviceAccount from "../../config/social-app-f8db4-firebase-adminsdk-fbsvc-2c16d02af1.json";

class NotificationService {
    private client: App;
    constructor() {
        this.client = initializeApp({
            credential: cert(serviceAccount as ServiceAccount),
        });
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
