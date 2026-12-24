import mongoose, { Types } from "mongoose";
import { AllowEnum, AvailabilityEnum, OnModelEnum } from "../../common/enum/user.enum.js";
import { softDelete } from "../../common/utils/softDelete.js";

export interface IPost {
    content: string;
    attachments: string[];
    createdBy: Types.ObjectId;
    folderId: string;
    tags?: Types.ObjectId[];
    likes?: Types.ObjectId[];
    allowComment: AllowEnum;
    availability: AvailabilityEnum;
}

const PostScheme = new mongoose.Schema<IPost>(
    {
        content: {
            type: String,
            required: function (this: IPost) {
                return !this?.attachments?.length;
            },
            trim: true,
        },
        attachments: {
            type: [String],
            default: [],
        },
        folderId: { type: String, trim: true },
        createdBy: { type: Types.ObjectId, ref: "User", required: true },
        tags: [{ type: Types.ObjectId, ref: "User" }],
        likes: [{ type: Types.ObjectId, ref: "User" }],
        allowComment: {
            type: String,
            enum: AllowEnum,
            default: AllowEnum.allow,
        },
        availability: {
            type: String,
            enum: AvailabilityEnum,
            default: AvailabilityEnum.public,
        },
    },
    {
        timestamps: true,
        strictQuery: true,
        toJSON: { virtuals: true },
        toObject: { virtuals: true },
    },
);

PostScheme.virtual('Comments',{
    ref:'Comment',
    localField:'_id',
    foreignField:'refId',
    match: { onModel: OnModelEnum.Post },
})

PostScheme.index({ createdBy: 1, createdAt: -1 });

softDelete<IPost>(PostScheme)

const PostModel =
    mongoose.models.Post || mongoose.model<IPost>("Post", PostScheme);
export default PostModel;
