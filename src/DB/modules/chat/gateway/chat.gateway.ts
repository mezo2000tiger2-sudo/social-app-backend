import { type Server, type Socket } from "socket.io";
import chatEvents from "./chat.events.js";

class ChatGateway {
    constructor() {}

    registerEvents = async (socket: Socket,io:Server) => {

        await chatEvents.hi(socket,io)
    };
}
export default new ChatGateway()
