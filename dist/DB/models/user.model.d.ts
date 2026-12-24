import mongoose, { Types } from "mongoose";
import { GenderEnum, providorEnum, roleEnum } from "../../common/enum/user.enum.js";
export interface IUser {
    fName: string;
    lName: string;
    email: string;
    password: string;
    profileImage: string[];
    gender?: GenderEnum | undefined;
    role?: roleEnum | undefined;
    isConfirmed: Boolean;
    friends?: Types.ObjectId[];
    phone?: number | undefined;
    age: number;
    providor: providorEnum;
    changeCredentialsAt?: Date;
}
declare const userModel: mongoose.Model<IUser>;
export default userModel;
//# sourceMappingURL=user.model.d.ts.map