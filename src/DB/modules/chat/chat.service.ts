import { ChatRepository } from "./../../repositories/chat.repository";
import type { Server, Socket } from "socket.io";
import { PostsRepository } from "../../repositories/posts.repository.js";
import { UserRepository } from "../../repositories/user.repository.js";
import R2Service from "../../services/r2.service.js";
import type { NextFunction, Request, Response } from "express";
import { AppError } from "../../../common/utils/globalErrorHandling.js";
import RedisService from "../../connectRedis.js";

class ChatService {
    private readonly _postRepo = new PostsRepository();
    private readonly _userRepo = new UserRepository();
    private readonly _chatRepo = new ChatRepository();
    private readonly _r2 = new R2Service();
    constructor() {}
    //=================================rest api=========================
    getChat = async (req: Request, res: Response, next: NextFunction) => {
        const { userId } = req.params;
        const {page=1,limit=5}=req.query as unknown as {page?:number,limit?:number}
        const chat = await this._chatRepo.findOne({
            filter: {
                participants: { $all: [userId, req.user._id] },
                group: { $exists: false },
            },
            options: {
                populate: [
                    { path: "participants" },
                    { path: "messages.createdBy" },
                ],
            },
            projection:{
                messages:{
                    $slice:[-(page*limit),limit]
                }
            }
        
        });
        if (!chat) throw new AppError("chat not found", 404);
        res.locals.data = { chat };
        res.locals.statusCode = 200;
        next();
    };
    // ================================socket.io========================
    hi = async (socket: Socket, io: Server) => {
        socket.emit("hiBack", "hi from be");
    };
    sendMessage = async (socket: Socket, io: Server, data: any) => {
        const { sendTo, content } = data;
        console.log({data})
        const createdBy = socket.data.user._id;
        const user = await this._userRepo.findById({ id: sendTo });

        if (!user) throw new AppError("sendTo not exist");

        const chat = await this._chatRepo.findOneAndUpdate({
            filter: {
                participants: { $all: [sendTo, createdBy] },
                group: { $exists: false },
            },
            update:{
                $push:{
                    messages:{
                        content,
                        createdBy
                    }
                }
            }
        });
        if(!chat){
            await this._chatRepo.create({participants:[sendTo, createdBy],createdBy,messages:[{content,createdBy}]})
        }
        io.to(await RedisService.getSockets(createdBy)).emit('successMessage',{content})
        io.to(await RedisService.getSockets(sendTo)).emit('newMessage',{content,from:socket.data.user})
    };
}

export default new ChatService();
