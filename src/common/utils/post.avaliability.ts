import { Request } from "express";
import { AvailabilityEnum } from "../enum/user.enum.js";

export const PostAvaliability = (req:Request) => {
    return [
        { availability: AvailabilityEnum.public },
        {
            createdBy: req.user._id,
            availability: AvailabilityEnum.private,
        },
        { tags: { $in: [req.user._id] } },
    ];
};
