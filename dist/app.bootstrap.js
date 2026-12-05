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
const successResponse_js_1 = require("./common/middleware/successResponse.js");
const connectDB_js_1 = __importDefault(require("./DB/connectDB.js"));
const connectRedis_js_1 = __importDefault(require("./DB/connectRedis.js"));
const s3_service_js_1 = __importDefault(require("./DB/services/s3.service.js"));
const promises_1 = require("node:stream/promises");
const notification_service_js_1 = __importDefault(require("./DB/services/notification.service.js"));
const post_controller_js_1 = __importDefault(require("./DB/modules/post/post.controller.js"));
const comment_controller_js_1 = __importDefault(require("./DB/modules/comment/comment.controller.js"));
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
    app.post("/send-notification", async (req, res, next) => {
        await notification_service_js_1.default.sendNotification({
            token: req.body.token,
            data: {
                title: "hihihihih",
                body: "hihihihih",
            },
        });
    });
    app.get("/upload/pre-signed/*path", async (req, res, next) => {
        const { download } = req.query;
        const { path } = req.params;
        const Key = path.join("/");
        const url = await new s3_service_js_1.default().getPreSignedUrl({
            Key,
            download: download == "true",
        });
        res.locals.data = url;
        res.locals.statusCode = 200;
        next();
    }, successResponse_js_1.GlobalSuccessResponse);
    app.get("/upload", async (req, res, next) => {
        const { folderName } = req.query;
        if (typeof folderName !== "string") {
            throw new globalErrorHandling_js_1.AppError("folderName query parameter is required", 400);
        }
        const { Contents } = await new s3_service_js_1.default().getFiles(folderName);
        const data = Contents?.map((file) => {
            return { key: file.Key };
        });
        res.locals.data = data;
        res.locals.statusCode = 200;
        next();
    }, successResponse_js_1.GlobalSuccessResponse);
    app.get("/upload/*path", async (req, res, next) => {
        const { dowenload } = req.query;
        const { path } = req.params;
        const Key = path.join("/");
        const result = await new s3_service_js_1.default().getFile(Key);
        const body = result.Body;
        res.setHeader("Content-type", result.ContentType);
        res.setHeader("cross-origin-resource-policy", "cross-origin");
        res.setHeader("content-disposition", "cross-origin");
        if (dowenload && dowenload == "true") {
            res.setHeader("Content-Disposition", `attachment; filename="${path.pop}"`);
        }
        (0, promises_1.pipeline)(body, res);
    });
    app.get("/", (req, res, next) => {
        res.locals.message = "welcome to my app";
        res.locals.statusCode = 200;
        next();
    }, successResponse_js_1.GlobalSuccessResponse);
    app.use("{/*demo}", (req, res) => {
        throw new globalErrorHandling_js_1.AppError(`the endpoint ${req.originalUrl} and the method ${req.method} are not found`, 404);
    });
    app.use(globalErrorHandling_js_1.GlobalErrorHandling);
};
exports.default = bootstrap;
//# sourceMappingURL=app.bootstrap.js.map