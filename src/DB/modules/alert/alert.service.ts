import { type NextFunction, type Request, type Response } from "express";
import { AppError } from "../../../common/utils/globalErrorHandling.js";
import { AlertRepository } from "../../repositories/alert.repository.js";

class AlertService {
    private readonly _alertRepo = new AlertRepository();

    list = async (req: Request, res: Response, next: NextFunction) => {
        const rawPage = req.query.page;
        const rawLimit = req.query.limit;
        const rawIsRead: unknown = req.query.is_read;

        const page =
            typeof rawPage === "string" || typeof rawPage === "number"
                ? Number(rawPage)
                : 1;
        const limit =
            typeof rawLimit === "string" || typeof rawLimit === "number"
                ? Number(rawLimit)
                : 10;
        const is_read =
            rawIsRead === undefined
                ? undefined
                : rawIsRead === true || rawIsRead === "true";

        const result = await this._alertRepo.listForRecipient({
            recipient_id: req.user._id,
            page,
            limit,
            ...(is_read === undefined ? {} : { is_read }),
        });

        res.locals.data = result.data;
        res.locals.meta = result.meta;
        res.locals.statusCode = 200;
        next();
    };

    markRead = async (req: Request, res: Response, next: NextFunction) => {
        const id = String(req.params.id ?? "");
        const alert = await this._alertRepo.markRead({
            recipient_id: req.user._id,
            id,
        });
        if (!alert) throw new AppError("alert not found", 404);

        res.locals.data = alert;
        res.locals.message = "alert marked as read";
        res.locals.statusCode = 200;
        next();
    };

    markAllRead = async (req: Request, res: Response, next: NextFunction) => {
        const result = await this._alertRepo.markAllRead(req.user._id);

        res.locals.data = { modifiedCount: result.modifiedCount };
        res.locals.message = "alerts marked as read";
        res.locals.statusCode = 200;
        next();
    };

    unreadCount = async (req: Request, res: Response, next: NextFunction) => {
        const count = await this._alertRepo.unreadCount(req.user._id);

        res.locals.data = { count };
        res.locals.statusCode = 200;
        next();
    };
}

export default new AlertService();
