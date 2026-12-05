import mongoose, { Types } from "mongoose";

export interface IComment {
    content: string;
    createdBy: Types.ObjectId;
    postId: Types.ObjectId;
    createdAt?: Date;
    folderId?: Types.ObjectId;
    attachments: {
        url: string;
        publicId: string;
    }[];
    updatedAt?: Date;
}

const commentSchema = new mongoose.Schema<IComment>(
    {
        content: {
            type: String,
            required: [true, "content is required"],
            trim: true,
            maxLength: [1000, "content must be at most 1000 characters"],
        },
        createdBy: {
            type: Types.ObjectId,
            ref: "User",
            required: [true, "comment author is required"],
            immutable: true,
        },
        attachments: [
            {
                url: { type: String, required: true },
                publicId: { type: String, required: true },
               },
        ],
        folderId: { type: String, trim: true },
        postId: {
            type: Types.ObjectId,
            ref: "Post",
            required: [true, "post is required"],
            immutable: true,
        },
    },
    {
        timestamps: true,
        strict: "throw",
        strictQuery: "throw",
    },
);

commentSchema.index({ postId: 1, createdAt: -1 });
commentSchema.index({ createdBy: 1, createdAt: -1 });

const commentModel: mongoose.Model<IComment> =
    mongoose.models.Comment ||
    mongoose.model<IComment>("Comment", commentSchema);

export default commentModel;
