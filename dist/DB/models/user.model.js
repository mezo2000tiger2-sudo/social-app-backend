"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importStar(require("mongoose"));
const user_enum_js_1 = require("../../common/enum/user.enum.js");
const softDelete_js_1 = require("../../common/utils/softDelete.js");
const userSchema = new mongoose_1.default.Schema({
    fName: {
        type: String,
        trim: true,
        required: [true, "first name is required"],
        minLength: [3, "first name must be at least 3 characters"],
        maxLength: [20, "first name must be at most 20 characters"],
    },
    lName: {
        type: String,
        trim: true,
        required: [true, "last name is required"],
        minLength: [3, "last name must be at least 3 characters"],
        maxLength: [20, "last name must be at most 20 characters"],
    },
    email: {
        type: String,
        trim: true,
        required: [true, "first name is required"],
        unique: true,
        lowercase: true,
        validate: {
            validator: function (value) {
                return /^[\w-\.]+@([\w-]+\.)+[\w-]{2,4}$/.test(value);
            },
            message: "please enter a valid email",
        },
    },
    password: {
        type: String,
        trim: true,
        required: [true, "password is required"],
    },
    gender: {
        type: String,
        enum: [user_enum_js_1.GenderEnum.male, user_enum_js_1.GenderEnum.female],
        default: user_enum_js_1.GenderEnum.male,
        trim: true,
        required: [true, "gender is required"],
    },
    role: {
        type: String,
        enum: [user_enum_js_1.roleEnum.user, user_enum_js_1.roleEnum.admin],
        default: user_enum_js_1.roleEnum.user,
        trim: true,
        required: [true, "role is required"],
    },
    friends: [{
            type: mongoose_1.Types.ObjectId,
            ref: 'User'
        }],
    age: {
        type: Number,
        required: [true, "age is required"],
        min: [18, "age must be at least 18"],
        max: [100, "age must be at most 100"],
    },
    phone: Number,
    profileImage: { type: [String], default: [] },
    isConfirmed: Boolean,
    changeCredentialsAt: Date,
    providor: {
        type: String,
        default: user_enum_js_1.providorEnum.system,
    },
}, {
    timestamps: true,
    strict: "throw",
    strictQuery: "throw",
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
});
(0, softDelete_js_1.softDelete)(userSchema);
userSchema
    .virtual("fullName")
    .get(function () {
    return this.fName + " " + this.lName;
})
    .set(function (value) {
    const [fName = "", lName = ""] = value.trim().split(/\s+/);
    this.fName = fName;
    this.lName = lName;
});
const userModel = mongoose_1.default.models.User || mongoose_1.default.model("User", userSchema);
exports.default = userModel;
//# sourceMappingURL=user.model.js.map