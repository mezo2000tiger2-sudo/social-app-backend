import { Router } from "express";
import { authentication } from "../../../common/middleware/authentecation.js";
import { GlobalSuccessResponse } from "../../../common/middleware/successResponse.js";
import { Validation } from "../../../common/middleware/validation.js";
import alertService from "./alert.service.js";
import {
    listAlertsSchema,
    markAlertReadSchema,
} from "./alert.validation.js";

const alertRoute = Router();

alertRoute.get(
    "/",
    authentication,
    Validation(listAlertsSchema),
    alertService.list,
    GlobalSuccessResponse,
);

alertRoute.get(
    "/unread-count",
    authentication,
    alertService.unreadCount,
    GlobalSuccessResponse,
);

alertRoute.patch(
    "/read-all",
    authentication,
    alertService.markAllRead,
    GlobalSuccessResponse,
);

alertRoute.patch(
    "/:id/read",
    authentication,
    Validation(markAlertReadSchema),
    alertService.markRead,
    GlobalSuccessResponse,
);

export default alertRoute;
