import { type Server, type Socket } from "socket.io";
import chatService from "../chat.service.js";

class ChatEvents {
    constructor() {}


        hi= async(socket: Socket,io:Server) => {
            socket.on("hi", async (data) => {
                await chatService.hi(socket,io)
            });
        };
}
export default new ChatEvents()
