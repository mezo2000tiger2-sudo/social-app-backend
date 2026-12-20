import { Server, type Socket } from "socket.io";
import { decoded_and_fetch_user } from "../../../common/middleware/authentecation.js";
import RedisService from "../../connectRedis.js";
import {Server as httpServer}from 'http'
import chatGateway from "../chat/gateway/chat.gateway.js";

class SocketGateway{
    constructor(){}
    initIo=async(httpServer:httpServer)=>{
        const io = new Server(httpServer, {
                cors: {
                    origin: "*",
                },
            });
        
            io.use(async (socket:Socket, next) => {
                const {authorization} = socket.handshake.auth || socket.handshake.headers;
                const {user} = await decoded_and_fetch_user(authorization);
                socket.data.user = user ;
                next();
            });
        
            io.on("connection", async(socket:Socket) => {
                console.log(socket.data.user);
                await RedisService.addSocket({userId:socket.data.user._id,SocketToken:socket.id})
                await chatGateway.registerEvents(socket,io)
                socket.on('disconnect',async()=>{
                    await RedisService.removeSocket({userId:socket.data.user._id,SocketToken:socket.id})
                })
            });
    }
}
export default new SocketGateway()