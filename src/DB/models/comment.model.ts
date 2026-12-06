import mongoose, { Types } from "mongoose";

export interface IComment {
    content: string;
    createdBy: Types.ObjectId;
    postId: Types.ObjectId;
    commentId: Types.ObjectId;
    createdAt?: Date;
    folderId?: string;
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
        },
        commentId: {
            type: Types.ObjectId,
            ref: "Comment",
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
    foreignField:'commentId'
})
commentSchema.index({ postId: 1, createdAt: -1 });
commentSchema.index({ createdBy: 1, createdAt: -1 });
commentSchema.index({ postId: 1});

const commentModel: mongoose.Model<IComment> =
    mongoose.models.Comment ||
    mongoose.model<IComment>("Comment", commentSchema);

export default commentModel;
