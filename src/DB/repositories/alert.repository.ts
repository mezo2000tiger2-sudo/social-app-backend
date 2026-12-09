import { Model, QueryFilter, Types } from "mongoose";
import alertModel, { IAlert } from "../models/alert.model.js";
import { DBRepository } from "./db.repository.js";

export class AlertRepository extends DBRepository<IAlert> {
    constructor(public readonly model: Model<IAlert> = alertModel) {
        super(model);
    }

    listForRecipient = async ({
        recipient_id,
        page = 1,
        limit = 10,
        is_read,
    }: {
        recipient_id: Types.ObjectId;
        page?: number;
        limit?: number;
        is_read?: boolean;
    }) => {
        const filter: QueryFilter<IAlert> = { recipient_id };
        if (is_read !== undefined) filter.is_read = is_read;

        const skip = (page - 1) * limit;
        const [data, totalDoc] = await Promise.all([
            this.model
                .find(filter)
                .sort({ created_at: -1 })
                .skip(skip)
                .limit(limit)
                .populate({
                    path: "sender_id",
                    select: "fName lName profileImage",
                })
                .exec(),
            this.model.countDocuments(filter).exec(),
        ]);

        return {
            data,
            meta: {
                totalDoc,
                totalPages: Math.ceil(totalDoc / limit),
                page,
                limit,
            },
        };
    };

    markRead = async ({
        recipient_id,
        id,
    }: {
        recipient_id: Types.ObjectId;
        id: string | Types.ObjectId;
    }) => {
        return await this.model
            .findOneAndUpdate(
                { _id: id, recipient_id },
                { $set: { is_read: true } },
                { new: true },
            )
            .exec();
    };

    markAllRead = async (recipient_id: Types.ObjectId) => {
        return await this.model
            .updateMany(
                { recipient_id, is_read: false },
                { $set: { is_read: true } },
            )
            .exec();
    };

    unreadCount = async (recipient_id: Types.ObjectId) => {
        return await this.model
            .countDocuments({ recipient_id, is_read: false })
            .exec();
    };
}
