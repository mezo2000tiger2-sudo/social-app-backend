import mongoose, { Types } from "mongoose";
import { OnModelEnum } from "../../common/enum/user.enum.js";
import { softDelete } from "../../common/utils/softDelete.js";

export interface IComment {
    content: string;
    createdBy: Types.ObjectId;
    refId: Types.ObjectId;
    onModel: OnModelEnum;
    createdAt?: Date;
    folderId?: string;
    attachments: string[];
    updatedAt?: Date;

}

const commentSchema = new mongoose.Schema<IComment>(
    {
        content: {
            type: String,
            required: function (this: IComment) {
                return !this?.attachments?.length;
            },
            trim: true,
            maxLength: [1000, "content must be at most 1000 characters"],
        },
        createdBy: {
            type: Types.ObjectId,
            ref: "User",
            required: [true, "comment author is required"],
        },
        attachments: {
            type: [String],
            default: [],
        },
        folderId: { type: String, trim: true },
        refId: {
            type: Types.ObjectId,
            refPath: "onModel",
            required: [true, "reference is required"],
        },
        onModel: {
            type: String,
            enum: Object.values(OnModelEnum),
            required: [true, "onModel is required"],
        },
    },
    {
        timestamps: true,
        strict: "throw",
        strictQuery: "throw",
        toJSON: { virtuals: true },
        toObject: { virtuals: true },
    },
);

commentSchema.virtual('replies',{
    ref:'Comment',
    localField:'_id',
    foreignField:'refId',
    match: { onModel: OnModelEnum.Comment },
})
commentSchema.index({ refId: 1, createdAt: -1 });
commentSchema.index({ createdBy: 1, createdAt: -1 });
commentSchema.index({ refId: 1});


softDelete<IComment>(commentSchema)

const commentModel: mongoose.Model<IComment> =
    mongoose.models.Comment ||
    mongoose.model<IComment>("Comment", commentSchema);

export default commentModel;
