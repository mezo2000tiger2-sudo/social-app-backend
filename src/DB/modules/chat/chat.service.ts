import type { Server, Socket } from "socket.io";
import { PostsRepository } from "../../repositories/posts.repository.js";
import { UserRepository } from "../../repositories/user.repository.js";
import R2Service from "../../services/r2.service.js";

class ChatService {
    private readonly _postRepo = new PostsRepository();
    private readonly _userRepo = new UserRepository();
    private readonly _r2 = new R2Service();
    constructor() {}

    // ================================socket.io========================
    hi = async (socket: Socket, io: Server) => {
        socket.emit("hiBack", "hi from be");
    };
}

export default new ChatService();
