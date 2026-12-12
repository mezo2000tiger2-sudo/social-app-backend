"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const config_service_js_1 = require("./config/config.service.js");
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
const helmet_1 = __importDefault(require("helmet"));
const globalErrorHandling_js_1 = require("./common/utils/globalErrorHandling.js");
const auth_controller_js_1 = __importDefault(require("./DB/modules/auth/auth.controller.js"));
const user_controller_js_1 = __importDefault(require("./DB/modules/user/user.controller.js"));
const alert_controller_js_1 = __importDefault(require("./DB/modules/alert/alert.controller.js"));
const connectDB_js_1 = __importDefault(require("./DB/connectDB.js"));
const connectRedis_js_1 = __importDefault(require("./DB/connectRedis.js"));
const post_controller_js_1 = __importDefault(require("./DB/modules/post/post.controller.js"));
const comment_controller_js_1 = __importDefault(require("./DB/modules/comment/comment.controller.js"));
const express_2 = require("graphql-http/lib/use/express");
const graphql_1 = require("graphql");
const port = config_service_js_1.PORT;
const app = (0, express_1.default)();
const limiter = (0, express_rate_limit_1.default)({
    windowMs: 60 * 1000,
    limit: 50,
    message: {
        success: false,
        error: "to many requests",
    },
});
const bootstrap = async () => {
    app.set("strict routing", true);
    await (0, connectDB_js_1.default)(port, app);
    await connectRedis_js_1.default.Connect_Redis();
    app.use(limiter, (0, helmet_1.default)(), express_1.default.json());
    app.use((0, cors_1.default)({
        origin: "*",
    }));
    app.use("/auth", auth_controller_js_1.default);
    app.use("/users", user_controller_js_1.default);
    app.use("/posts", post_controller_js_1.default);
    app.use("/comments", comment_controller_js_1.default);
    app.use("/alerts", alert_controller_js_1.default);
    // app.get(
    //     "/upload/pre-signed/*path",
    //     async (req: Request, res: Response, next: NextFunction) => {
    //         const { download } = req.query;
    //         const { path } = req.params as { path: string[] };
    //         const Key = path.join("/");
    //         const url = await new S3Service().getPreSignedUrl({
    //             Key,
    //             download: download == "true",
    //         });
    //         res.locals.data = url;
    //         res.locals.statusCode = 200;
    //         next();
    //     },
    //     GlobalSuccessResponse,
    // );
    // app.get(
    //     "/upload",
    //     async (req: Request, res: Response, next: NextFunction) => {
    //         const { folderName } = req.query;
    //         if (typeof folderName !== "string") {
    //             throw new AppError(
    //                 "folderName query parameter is required",
    //                 400,
    //             );
    //         }
    //         const { Contents } = await new S3Service().getFiles(folderName);
    //         const data = Contents?.map((file) => {
    //             return { key: file.Key };
    //         });
    //         res.locals.data = data;
    //         res.locals.statusCode = 200;
    //         next();
    //     },
    //     GlobalSuccessResponse,
    // );
    // app.get(
    //     "/upload/*path",
    //     async (req: Request, res: Response, next: NextFunction) => {
    //         const { dowenload } = req.query;
    //         const { path } = req.params as { path: string[] };
    //         const Key = path.join("/");
    //         const result = await new S3Service().getFile(Key);
    //         const body = result.Body as NodeJS.ReadableStream;
    //         res.setHeader("Content-type", result.ContentType!);
    //         res.setHeader("cross-origin-resource-policy", "cross-origin");
    //         res.setHeader("content-disposition", "cross-origin");
    //         if (dowenload && dowenload == "true") {
    //             res.setHeader(
    //                 "Content-Disposition",
    //                 `attachment; filename="${path.pop}"`,
    //             );
    //         }
    //         pipeline(body, res);
    //     },
    // );
    // app.get(
    //     "/",
    //     (req: Request, res: Response, next: NextFunction) => {
    //         res.locals.message = "welcome to my app";
    //         res.locals.statusCode = 200;
    //         next();
    //     },
    //     GlobalSuccessResponse,
    // );
    const users = [
        { id: 1, name: "ahmed", age: "20", gender: "male" },
        { id: 2, name: "ali", age: "22", gender: "male" },
        { id: 3, name: "mohamed", age: "25", gender: "male" },
    ];
    const schema = new graphql_1.GraphQLSchema({
        query: new graphql_1.GraphQLObjectType({
            name: "query",
            fields: {
                getUser: {
                    type: new graphql_1.GraphQLObjectType({
                        name: "getUser",
                        fields: {
                            id: { type: graphql_1.GraphQLInt },
                            name: { type: graphql_1.GraphQLString },
                            age: { type: graphql_1.GraphQLString },
                            gender: { type: graphql_1.GraphQLString },
                        },
                    }),
                    args: {
                        id: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLInt) }
                    },
                    resolve: (parent, args) => {
                        return users.find(user => user.id === args.id);
                    },
                },
                getUsers: {
                    type: new graphql_1.GraphQLList(new graphql_1.GraphQLObjectType({
                        name: "getUsers",
                        fields: {
                            id: { type: graphql_1.GraphQLInt },
                            name: { type: graphql_1.GraphQLString },
                            age: { type: graphql_1.GraphQLString },
                            gender: { type: graphql_1.GraphQLString },
                        },
                    })),
                    resolve: (parent, args) => {
                        return users;
                    },
                },
            },
        }),
        mutation: new graphql_1.GraphQLObjectType({
            name: "mutation",
            fields: {
                createUser: {
                    type: new graphql_1.GraphQLObjectType({
                        name: "createUser",
                        fields: {
                            id: { type: graphql_1.GraphQLInt },
                            name: { type: graphql_1.GraphQLString },
                            age: { type: graphql_1.GraphQLString },
                            gender: { type: graphql_1.GraphQLString },
                        },
                    }),
                    args: {
                        id: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLInt) },
                        name: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLString) },
                        age: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLString) },
                        gender: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLString) },
                    },
                    resolve: (parent, args) => {
                        const { id, name, age, gender } = args;
                        const userExists = users.find(user => user.id === id);
                        if (userExists) {
                            throw new Error(`User with id ${id} already exists.`);
                        }
                        users.push({ id, name, age, gender });
                        return { id, name, age, gender };
                    }
                }
            }
        })
    });
    app.use("/graphql", (0, express_2.createHandler)({ schema }));
    app.use("{/*demo}", (req, res) => {
        throw new globalErrorHandling_js_1.AppError(`the endpoint ${req.originalUrl} and the method ${req.method} are not found`, 404);
    });
    app.use(globalErrorHandling_js_1.GlobalErrorHandling);
};
exports.default = bootstrap;
//# sourceMappingURL=app.bootstrap.js.map