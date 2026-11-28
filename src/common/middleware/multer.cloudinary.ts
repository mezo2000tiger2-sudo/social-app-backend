import type { Request } from "express";
import cloudinary from "../utils/cloudinary.js";
import multer, { FileFilterCallback, StorageEngine } from "multer";
import { AppError } from "../utils/globalErrorHandling.js";

declare global {
    namespace Express {
        namespace Multer {
            interface File {
                resource_type?: string;
            }
        }
    }
}
type CustomStorage = string | ((req: Request) => string);

export function multerCloudinary({
    customStorage = "general",
    customTypes = [],
}: { customStorage?: CustomStorage; customTypes?: string[] } = {}) {
    const getFolder = (req: Request) => {
        const storage =
            typeof customStorage === "function" ? customStorage(req) : customStorage;
        return `social-app/${storage}`;
    };

    const storage: StorageEngine = {
        _handleFile(req, file, cb) {
            const folder = getFolder(req);
            let settled = false;
            const finish = (
                error?: unknown,
                info?: Partial<Express.Multer.File>,
            ) => {
                if (settled) return;
                settled = true;
                cb(error ?? null, info);
            };

            const uploadStream = cloudinary.uploader.upload_stream(
                {
                    folder,
                    resource_type: "auto",
                },
                (error, result) => {
                    if (error) return finish(error);
                    if (!result) {
                        return finish(
                            new AppError(
                                "no result from cloudinary upload",
                                500,
                            ),
                        );
                    }
                    finish(null, {
                        path: result.secure_url,
                        filename: result.public_id,
                        size: result.bytes,
                        resource_type: result.resource_type,
                    });
                },
            );

            file.stream.on("error", (error) => {
                uploadStream.destroy();
                finish(error);
            });
            file.stream.pipe(uploadStream);
            
        },

        _removeFile(req, file, cb) {
            cloudinary.uploader.destroy(
                file.filename,
                { resource_type: file.resource_type || "image" },
                (error) => cb(error ?? null),
            );
        },
    };

    function fileFilter(req:Request, file:Express.Multer.File, cb:FileFilterCallback) {
        if (!customTypes.includes(file.mimetype)) {
            return cb(new AppError("inValid file!"));
        }
        cb(null, true);
    }

    return multer({ storage, fileFilter });
}
