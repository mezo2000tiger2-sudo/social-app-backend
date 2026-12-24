import mongoose, { Types } from "mongoose";
import { softDelete } from "../../common/utils/softDelete.js";

export interface IMessage{
    content:string,
    createdBy:Types.ObjectId,
}
export interface IChat {
    //ovo
    messages: IMessage[];
    participants: Types.ObjectId[];
    createdBy:Types.ObjectId,
    //ovm
    group?:string,
    groupImage ?:string,
    roomId?:string
}
const messageSchema = new mongoose.Schema<IMessage>({
    content:{type:String,required:true},
    createdBy:{type:Types.ObjectId,ref:'User'},
},{
    timestamps:true,
    strict:'throw',
    strictQuery:'throw',
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
})

const chatSchema = new mongoose.Schema<IChat>({
    messages:[messageSchema],
    participants:[{type:Types.ObjectId,ref:'User',required:true}],
    createdBy:{type:Types.ObjectId,ref:'User'},
    group:{type:String},
    groupImage:{type:String},
    roomId:{type:String}


},{
    timestamps:true,
    strict:'throw',
    strictQuery:'throw',
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
})

softDelete<IMessage>(messageSchema)


const chatModel: mongoose.Model<IChat> =
    mongoose.models.Chat || mongoose.model<IChat>('Chat', chatSchema);
export default chatModel;