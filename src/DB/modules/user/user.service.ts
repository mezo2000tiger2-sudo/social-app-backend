import { NextFunction, Request, Response } from "express";
import { HydratedDocument } from "mongoose";
import { IUser } from "../../models/user.model.js";
import { UserRepository } from "../../repositories/user.repository.js";
import { Compare, Hash } from "../../../common/security/hash.js";
import { AppError } from "../../../common/utils/globalErrorHandling.js";
import R2Service from "../../services/r2.service.js";
import { getPreSignedUrls } from "../../../common/utils/r2.js";

class UserService {
    private readonly _userRepo = new UserRepository();
    private readonly _r2 = new R2Service();

    private _serializeUser = async (user: HydratedDocument<IUser>) => {
        const profileImageKeys = [...(user.profileImage ?? [])];
        const profileImage = await getPreSignedUrls(profileImageKeys);

        return {
            ...user.toObject(),
            profileImage,
            profileImageKeys,
        };
    };

    private _serializeUserObject = async (user: Record<string, any>) => {
        const profileImageKeys = Array.isArray(user.profileImage)
            ? user.profileImage.filter(
                  (key: unknown): key is string => typeof key === "string",
              )
            : [];
        const profileImage = await getPreSignedUrls(profileImageKeys);

        return {
            ...user,
            profileImage,
            profileImageKeys,
        };
    };

    getProfile = async (req: Request, res: Response, next: NextFunction) => {
        // const user = req.user;
        const user=await this._userRepo.findOne({
            filter:{_id:req.user._id},
            options:{
                populate:[
                    {
                        path:'friends'
                    }
                ]
            }
        })
        if (!user) throw new AppError("user not found", 404);

        res.locals.data = await this._serializeUser(user);
        res.locals.statusCode = 200;
        next();
    };
    updateProfile = async (req: Request, res: Response, next: NextFunction) => {
        let updatedUser;
        const user = req.user!;
        const file = req.file;
        const oldKeys = [...(user.profileImage ?? [])];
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

        let newKey: string | undefined;
        if (file) {
            newKey = await this._r2.uploadFile({
                path: "social-app/avatars",
                file,
            });
            updateQuery.profileImage = [newKey];
        }

        try {
            updatedUser = await this._userRepo.findByIdAndUpdate({
                id: user._id,
                update: updateQuery,
            });
            if (!updatedUser) throw new AppError("user not found", 404);
        } catch (error) {
            if (newKey) {
                await this._r2.deleteFile(newKey).catch((cleanupError) =>
                    console.error("failed to clean up R2 upload", cleanupError),
                );
            }
            throw error;
        }

        if (newKey && oldKeys.length) {
            await this._r2.deleteFiles(oldKeys).catch((cleanupError) =>
                console.error("failed to delete old R2 files", cleanupError),
            );
        }

        res.locals.data = await this._serializeUser(updatedUser);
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

        res.locals.data = await Promise.all(
            users.map((user) => this._serializeUserObject(user.toObject())),
        );
        res.locals.statusCode = 200;
        next();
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

        res.locals.data = updatedUser
            ? await this._serializeUser(updatedUser)
            : updatedUser;
        res.locals.statusCode = 201;
        next();
    };
}

export default new UserService();
