import { Model} from "mongoose";
import { DBRepository } from "./db.repository.js";
import chatModel, { IChat } from "../models/chat.model.js";

export class ChatRepository extends DBRepository<IChat> {
    constructor(public readonly model:Model<IChat>=chatModel) {
        super(model);
    }
}
