"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OnModelEnum = exports.AllowEnum = exports.AvailabilityEnum = exports.providorEnum = exports.roleEnum = exports.GenderEnum = void 0;
var GenderEnum;
(function (GenderEnum) {
    GenderEnum["male"] = "male";
    GenderEnum["female"] = "female";
})(GenderEnum || (exports.GenderEnum = GenderEnum = {}));
var roleEnum;
(function (roleEnum) {
    roleEnum["user"] = "user";
    roleEnum["admin"] = "admin";
})(roleEnum || (exports.roleEnum = roleEnum = {}));
var providorEnum;
(function (providorEnum) {
    providorEnum["system"] = "system";
    providorEnum["google"] = "google";
})(providorEnum || (exports.providorEnum = providorEnum = {}));
var AvailabilityEnum;
(function (AvailabilityEnum) {
    AvailabilityEnum["public"] = "public";
    AvailabilityEnum["private"] = "private";
})(AvailabilityEnum || (exports.AvailabilityEnum = AvailabilityEnum = {}));
var AllowEnum;
(function (AllowEnum) {
    AllowEnum["allow"] = "allow";
    AllowEnum["notAllow"] = "notAllow";
})(AllowEnum || (exports.AllowEnum = AllowEnum = {}));
var OnModelEnum;
(function (OnModelEnum) {
    OnModelEnum["Post"] = "Post";
    OnModelEnum["Comment"] = "Comment";
})(OnModelEnum || (exports.OnModelEnum = OnModelEnum = {}));
//# sourceMappingURL=user.enum.js.map