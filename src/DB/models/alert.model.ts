import mongoose, { Types } from "mongoose";
import { softDelete } from "../../common/utils/softDelete.js";

export interface IAlert {
    recipient_id: Types.ObjectId;
    sender_id: Types.ObjectId;
    type: string;
    target_id: Types.ObjectId;
    is_read: boolean;
    created_at: Date;
}

const alertSchema = new mongoose.Schema<IAlert>(
    {
        recipient_id: {
            type: Types.ObjectId,
            ref: "User",
            required: [true, "recipient_id is required"],
        },
        sender_id: {
            type: Types.ObjectId,
            ref: "User",
            required: [true, "sender_id is required"],
        },
        type: {
            type: String,
            required: [true, "type is required"],
            trim: true,
        },
        target_id: {
            type: Types.ObjectId,
            required: [true, "target_id is required"],
        },
        is_read: {
            type: Boolean,
            required: [true, "is_read is required"],
            default: false,
        },
        created_at: {
            type: Date,
            required: [true, "created_at is required"],
            default: Date.now,
        },
    },
    {
        strict: "throw",
        strictQuery: "throw",
    },
);

alertSchema.index({ recipient_id: 1, created_at: -1 });
alertSchema.index({
    recipient_id: 1,
    is_read: 1,
    created_at: -1,
});

softDelete<IAlert>(alertSchema)

const alertModel: mongoose.Model<IAlert> =
    mongoose.models.Alert || mongoose.model<IAlert>("Alert", alertSchema);

export default alertModel;
