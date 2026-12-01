import { Model } from "mongoose";
import { DBRepository } from "./db.repository.js";
import followModel, { IFollow } from "../models/follow.model.js";
import commentModel, { IComment } from "../models/comment.model.js";

export class CommentRepository extends DBRepository<IComment> {

    constructor(public readonly model: Model<IComment> = commentModel) {
        super(model);
    }

}
