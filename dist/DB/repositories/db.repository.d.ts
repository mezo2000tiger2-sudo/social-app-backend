import { Model, MongooseUpdateQueryOptions, PopulateOptions, ProjectionType, Types, UpdateQuery } from "mongoose";
import { QueryFilter, QueryOptions } from "mongoose";
export declare abstract class DBRepository<T> {
    readonly model: Model<T>;
    constructor(model: Model<T>);
    create: (data: Partial<T>) => Promise<import("mongoose").IfAny<T, any, import("mongoose").Document<unknown, {}, T, {}, import("mongoose").DefaultSchemaOptions> & import("mongoose").Require_id<T> & {
        __v: number;
    } & import("mongoose").AddDefaultId<T, {}, import("mongoose").DefaultSchemaOptions>>[]>;
    findOne: ({ filter, options, projection, }: {
        filter: QueryFilter<T>;
        options?: QueryOptions<T>;
        projection?: ProjectionType<T>;
    }) => Promise<import("mongoose").IfAny<T, any, import("mongoose").Document<unknown, {}, T, {}, import("mongoose").DefaultSchemaOptions> & import("mongoose").Require_id<T> & {
        __v: number;
    } & import("mongoose").AddDefaultId<T, {}, import("mongoose").DefaultSchemaOptions>> | null>;
    find: ({ filter, options, projection, }: {
        filter?: QueryFilter<T>;
        options?: QueryOptions<T>;
        projection?: ProjectionType<T>;
    }) => Promise<import("mongoose").IfAny<T, any, import("mongoose").Document<unknown, {}, T, {}, import("mongoose").DefaultSchemaOptions> & import("mongoose").Require_id<T> & {
        __v: number;
    } & import("mongoose").AddDefaultId<T, {}, import("mongoose").DefaultSchemaOptions>>[]>;
    paginate: ({ page, limit, populate, sort, search, }: {
        page?: number | string;
        limit?: number | string;
        populate?: PopulateOptions | (string | PopulateOptions)[];
        sort?: string;
        search?: QueryFilter<T>;
    }) => Promise<{
        data: import("mongoose").IfAny<T, any, import("mongoose").Document<unknown, {}, T, {}, import("mongoose").DefaultSchemaOptions> & import("mongoose").Require_id<T> & {
            __v: number;
        } & import("mongoose").AddDefaultId<T, {}, import("mongoose").DefaultSchemaOptions>>[];
        meta: {
            totalDoc: number;
            totalPages: number;
            page: number;
            limit: number;
        };
    }>;
    countDocuments: ({ filter, options, }: {
        filter?: QueryFilter<T>;
        options?: QueryOptions<T>;
    }) => Promise<number>;
    findOneAndUpdate: ({ update, filter, options, }: {
        update: UpdateQuery<T>;
        filter: QueryFilter<T>;
        options?: QueryOptions<T>;
    }) => Promise<import("mongoose").IfAny<T, any, import("mongoose").Document<unknown, {}, T, {}, import("mongoose").DefaultSchemaOptions> & import("mongoose").Require_id<T> & {
        __v: number;
    } & import("mongoose").AddDefaultId<T, {}, import("mongoose").DefaultSchemaOptions>> | null>;
    findById: ({ id, options, }: {
        id: string;
        options?: QueryOptions<T>;
    }) => Promise<import("mongoose").IfAny<T, any, import("mongoose").Document<unknown, {}, T, {}, import("mongoose").DefaultSchemaOptions> & import("mongoose").Require_id<T> & {
        __v: number;
    } & import("mongoose").AddDefaultId<T, {}, import("mongoose").DefaultSchemaOptions>> | null>;
    updateOne: ({ filter, update, options, }: {
        filter: QueryFilter<T>;
        update: UpdateQuery<T>;
        options?: MongooseUpdateQueryOptions;
    }) => Promise<import("mongoose").UpdateWriteOpResult>;
    findByIdAndUpdate: ({ id, update, options, }: {
        id: Types.ObjectId;
        update: UpdateQuery<T>;
        options?: MongooseUpdateQueryOptions;
    }) => Promise<import("mongoose").IfAny<T, any, import("mongoose").Document<unknown, {}, T, {}, import("mongoose").DefaultSchemaOptions> & import("mongoose").Require_id<T> & {
        __v: number;
    } & import("mongoose").AddDefaultId<T, {}, import("mongoose").DefaultSchemaOptions>> | null>;
    deleteOne: ({ filter, options, }: {
        filter: QueryFilter<T>;
        options?: QueryOptions<T>;
    }) => Promise<import("mongodb").DeleteResult>;
    deleteMany: ({ filter, options, }: {
        filter: QueryFilter<T>;
        options?: QueryOptions<T>;
    }) => Promise<import("mongodb").DeleteResult>;
    findOneAndDelete: ({ filter, options, }: {
        filter: QueryFilter<T>;
        options?: QueryOptions<T>;
    }) => Promise<import("mongoose").IfAny<T, any, import("mongoose").Document<unknown, {}, T, {}, import("mongoose").DefaultSchemaOptions> & import("mongoose").Require_id<T> & {
        __v: number;
    } & import("mongoose").AddDefaultId<T, {}, import("mongoose").DefaultSchemaOptions>> | null>;
}
//# sourceMappingURL=db.repository.d.ts.map