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
const graphql_fields_js_1 = require("./DB/modules/graphql/graphql.fields.js");
const socket_gateway_js_1 = __importDefault(require("./DB/modules/gateway/socket.gateway.js"));
const r2_service_js_1 = __importDefault(require("./DB/services/r2.service.js"));
const node_stream_1 = require("node:stream");
const chat_controller_js_1 = __importDefault(require("./DB/modules/chat/chat.controller.js"));
const port = config_service_js_1.PORT;
const app = (0, express_1.default)();
const r2Service = new r2_service_js_1.default();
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
    await (0, connectDB_js_1.default)();
    await connectRedis_js_1.default.Connect_Redis();
    const httpServer = app.listen(port, () => {
        console.log(`Server is running on port ${port}`);
    });
    await socket_gateway_js_1.default.initIo(httpServer);
    app.use(limiter, (0, helmet_1.default)(), express_1.default.json());
    app.use((0, cors_1.default)({
        origin: "*",
    }));
    app.use("/auth", auth_controller_js_1.default);
    app.use("/users", user_controller_js_1.default);
    app.use("/posts", post_controller_js_1.default);
    app.use("/comments", comment_controller_js_1.default);
    app.use("/alerts", alert_controller_js_1.default);
    app.use("/chat", chat_controller_js_1.default);
    app.get("/upload/*path", async (req, res) => {
        const { path } = req.params;
        const { download } = req.query;
        const Key = path.join("/");
        const file = await r2Service.getFile(Key);
        if (!file.Body)
            throw new globalErrorHandling_js_1.AppError("file not found", 404);
        const stream = file.Body;
        res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
        res.setHeader("Content-Type", file.ContentType ?? "application/octet-stream");
        if (download === "true") {
            const filename = path.at(-1);
            res.setHeader("Content-Disposition", `attachment; filename="${filename.replace(/"/g, "")}"; filename*=UTF-8''${encodeURIComponent(filename)}`);
        }
        (0, node_stream_1.pipeline)(stream, res, (error) => {
            if (error)
                console.error("File stream failed:", error);
        });
    });
    app.use("/graphql", (0, express_2.createHandler)({
        schema: graphql_fields_js_1.graphql_schema,
        context: (req) => ({ req }),
    }));
    app.use("{/*demo}", (req, res) => {
        throw new globalErrorHandling_js_1.AppError(`the endpoint ${req.originalUrl} and the method ${req.method} are not found`, 404);
    });
    app.use(globalErrorHandling_js_1.GlobalErrorHandling);
};
exports.default = bootstrap;
//# sourceMappingURL=app.bootstrap.js.map