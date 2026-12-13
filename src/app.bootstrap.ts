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
import {graphql_schema} from "./DB/modules/graphql/graphql.fields.js";
import { authentication } from "./common/middleware/authentecation.js";

const port = PORT;
const app = express();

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
    await connectDb(port, app);
    await RedisService.Connect_Redis();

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

    const users=[
        {id:1,name:"ahmed",age:"20",gender:"male"},
        {id:2,name:"ali",age:"22",gender:"male"},
        {id:3,name:"mohamed",age:"25",gender:"male"},
    ]


    app.use("/graphql", createHandler({
        schema: graphql_schema,
        context: (req) => ({ req }),
    }));

    app.use("{/*demo}", (req, res) => {
        throw new AppError(
            `the endpoint ${req.originalUrl} and the method ${req.method} are not found`,
            404,
        );
    });

    app.use(GlobalErrorHandling);
};
export default bootstrap;
