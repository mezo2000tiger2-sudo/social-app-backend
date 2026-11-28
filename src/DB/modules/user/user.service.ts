import { NextFunction, Request, Response } from "express";
import { IUser } from "../../models/user.model.js";
import { UserRepository } from "../../repositories/user.repository.js";
import { Compare, Hash } from "../../../common/security/hash.js";
import { AppError } from "../../../common/utils/globalErrorHandling.js";
import cloudinary from "../../../common/utils/cloudinary.js";

class UserService {
    private readonly _userRepo = new UserRepository();

    getProfile = async (req: Request, res: Response, next: NextFunction) => {
        const user = req.user;

        res.locals.data = user;
        res.locals.statusCode = 200;
        next();
    };
    updateProfile = async (req: Request, res: Response, next: NextFunction) => {
        let updatedUser;
        const user = req.user!;
        const file = req.file;
        const oldPublicIds = (user.profileImage ?? [])
            .map((image) => image.publicId)
            .filter((publicId): publicId is string => Boolean(publicId));
        const { fName, lName, age, gender, phone } = req.body;
        if (!file && Object.keys(req.body).length === 0) {
            throw new AppError("at least one field is required", 400);
        }
        const updateQuery: Partial<IUser> = {};
        if (fName !== undefined) updateQuery.fName = fName;
        if (lName !== undefined) updateQuery.lName = lName;
        if (age !== undefined) updateQuery.age = Number(age);
        if (gender !== undefined) updateQuery.gender = gender;
        if (phone !== undefined) updateQuery.phone = Number(phone);
        if (file)
            updateQuery.profileImage = [
                { url: file.path, publicId: file.filename },
            ];

        try {
            updatedUser = await this._userRepo.findByIdAndUpdate({
                id: user._id,
                update: updateQuery,
            });
            if (!updatedUser) throw new AppError("user not found", 404);
        } catch (error) {
            if (file) {
                await cloudinary.uploader.destroy(file.filename, {
                    resource_type: file.resource_type ?? "image",
                });
            }
            throw error;
        }

        if (file) {
            for (const publicId of oldPublicIds) {
                if (publicId === file.filename) continue;
                try {
                    await cloudinary.uploader.destroy(publicId, {
                        resource_type: file.resource_type ?? "image",
                    });
                } catch (error) {
                    console.error(
                        "failed to delete old cloudinary image",
                        publicId,
                        error,
                    );
                }
            }
        }

        res.locals.data = updatedUser;
        res.locals.statusCode = 200;
        next();
    };

    searchUsers = async (req: Request, res: Response, next: NextFunction) => {
        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 10;
        const search = String(req.query.search ?? "").replace(
            /[.*+?^${}()|[\]\\]/g,
            "\\$&",
        );

        const users = await this._userRepo.find({
            filter: {
                $or: [
                    { fName: new RegExp(search, "i") },
                    { lName: new RegExp(search, "i") },
                ],
            },
            options: {
                select: "-password",
                skip: (page - 1) * limit,
                limit,
            },
        });

        res.locals.data = users;
        res.locals.statusCode = 200;
    };

    updatePassword = async (
        req: Request,
        res: Response,
        next: NextFunction,
    ) => {
        const { oldpassword, newpassword } = req.body;
        const user = req.user!;
        if (!Compare(oldpassword, user.password)) {
            throw new AppError("inValid old password", 401);
        }
        user.password = Hash(newpassword);
        user.changeCredentialsAt = new Date();
        const updatedUser = await this._userRepo.findByIdAndUpdate({
            id: user._id,
            update: {
                password: user.password,
                changeCredentialsAt: user.changeCredentialsAt,
            },
        });

        res.locals.data = updatedUser;
        res.locals.statusCode = 201;
        next();
    };
}

export default new UserService();
