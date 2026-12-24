import { PORT } from "./config/config.service.js";
import express from "express";
import cors from "cors";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import {
    AppError,
    GlobalErrorHandling,
} from "./common/utils/globalErrorHandling.js";
import authRoute from "./DB/modules/auth/auth.controller.js";
import userRoute from "./DB/modules/user/user.controller.js";
import alertRoute from "./DB/modules/alert/alert.controller.js";
import connectDb from "./DB/connectDB.js";
import RedisService from "./DB/connectRedis.js";
import postRoute from "./DB/modules/post/post.controller.js";
import commentRoute from "./DB/modules/comment/comment.controller.js";
import { createHandler } from "graphql-http/lib/use/express";
import { graphql_schema } from "./DB/modules/graphql/graphql.fields.js";
import socketGateway from "./DB/modules/gateway/socket.gateway.js";
import R2Service from "./DB/services/r2.service.js";
import {pipeline} from 'node:stream'
import chatRoute from "./DB/modules/chat/chat.controller.js";

const port = PORT;
const app = express();
const r2Service = new R2Service();

const limiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 50,
    message: {
        success: false,
        error: "to many requests",
    },
});

const bootstrap = async () => {
    app.set("strict routing", true);
    await connectDb();
    await RedisService.Connect_Redis();
    const httpServer = app.listen(port, () => {
        console.log(`Server is running on port ${port}`);
    });
    await socketGateway.initIo(httpServer);

    app.use(limiter, helmet(), express.json());
    app.use(
        cors({
            origin: "*",
        }),
    );

    app.use("/auth", authRoute);
    app.use("/users", userRoute);
    app.use("/posts", postRoute);
    app.use("/comments", commentRoute);
    app.use("/alerts", alertRoute);
    app.use("/chat", chatRoute);

    app.get("/upload/*path", async (req, res) => {
        const { path } = req.params as { path: string[] };
        const { download } = req.query;
        const Key = path.join("/");

        const file = await r2Service.getFile(Key);
        if (!file.Body) throw new AppError("file not found", 404);
        const stream = file.Body as unknown as NodeJS.ReadableStream;

        res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
        res.setHeader(
            "Content-Type",
            file.ContentType ?? "application/octet-stream",
        );
        if (download === "true") {
            const filename = path.at(-1)!;
            res.setHeader(
                "Content-Disposition",
                `attachment; filename="${filename.replace(/"/g, "")}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
            );
        }
        pipeline(stream, res, (error) => {
            if (error) console.error("File stream failed:", error);
        });
    });

    app.use(
        "/graphql",
        createHandler({
            schema: graphql_schema,
            context: (req) => ({ req }),
        }),
    );

    app.use("{/*demo}", (req, res) => {
        throw new AppError(
            `the endpoint ${req.originalUrl} and the method ${req.method} are not found`,
            404,
        );
    });

    app.use(GlobalErrorHandling);
};
export default bootstrap;
