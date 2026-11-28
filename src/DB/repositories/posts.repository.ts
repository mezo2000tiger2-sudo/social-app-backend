import { Model} from "mongoose";
import { DBRepository } from "./db.repository.js";
import postModel, { IPost } from "../models/post.model.js";

export class PostsRepository extends DBRepository<IPost> {

    constructor(public readonly model:Model<IPost>=postModel) {
        super(model);
    }

}
