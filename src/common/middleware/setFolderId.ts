import { randomUUID } from "node:crypto";
import { NextFunction, Request, Response } from "express";

declare global {
    namespace Express {
        interface Request {
            folderId: string;
        }
    }
}

export function setFolderId(req: Request, res: Response, next: NextFunction) {
    req.folderId = randomUUID();
    next();
}
