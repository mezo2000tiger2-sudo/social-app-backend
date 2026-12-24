import { type Query, type Schema } from "mongoose";

export function softDelete<T>(schema: Schema<T>) {
    schema.path("isDeleted", { type: Boolean, default: false });
    // soft delete
    schema.pre(
        ["deleteOne", "deleteMany", "findOneAndDelete"],
        async function (this: Query<any, any>) {
            const method =
                (this as any).op === "deleteMany" ? "updateMany" : "updateOne";
            await this.model[method](
                { ...this.getFilter(), isDeleted: { $ne: true } },
                { isDeleted: true },
            );
            this.setQuery({ _id: { $in: [] } }); // cancel the real delete
        },
    );

    // hide deleted
    schema.pre(
        ["find", "findOne", "findOneAndUpdate", "countDocuments"],
        function (this: Query<any, any>) {
            this.where({ isDeleted: { $ne: true } });
        },
    );
}
