import {
    Model,
    MongooseUpdateQueryOptions,
    PopulateOptions,
    ProjectionType,
    Types,
    UpdateQuery,
} from "mongoose";
import { QueryFilter, QueryOptions } from "mongoose";

export abstract class DBRepository<T> {
    constructor(public readonly model: Model<T>) {}

    create = async (data: Partial<T>) => {
        return await this.model.create([data]);
    };

    findOne = async ({
        filter,
        options = {},
        projection,
    }: {
        filter: QueryFilter<T>;
        options?: QueryOptions<T>;
        projection?: ProjectionType<T>;
    }) => {
        const { limit, skip, sort, lean, populate, select, session } = options;
        const query = this.model.findOne(filter);

        if (limit) query.limit(limit);
        if (skip) query.skip(skip);
        if (sort) query.sort(sort);
        if (select) query.select(select);
        if (projection) query.select(projection);
        if (lean) query.lean();
        if (populate) query.populate(populate as PopulateOptions);
        if (session) query.session(session);

        return query.exec();
    };

    find = async ({
        filter = {},
        options = {},
        projection,
    }: {
        filter?: QueryFilter<T>;
        options?: QueryOptions<T>;
        projection?: ProjectionType<T>;
    }) => {
        const { limit, skip, sort, lean, populate, select, session } = options;
        const query = this.model.find(filter);

        if (limit) query.limit(limit);
        if (skip) query.skip(skip);
        if (sort) query.sort(sort);
        if (select) query.select(select);
        if (projection) query.select(projection);
        if (lean) query.lean();
        if (populate) query.populate(populate as PopulateOptions);
        if (session) query.session(session);

        return query.exec();
    };

    paginate = async ({
        page = 1,
        limit = 10,
        populate,
        sort,
        search,
    }: {
        page?: number | string;
        limit?: number | string;
        populate?: PopulateOptions | (string | PopulateOptions)[];
        sort?: string;
        search?: QueryFilter<T>;
    }) => {
        page = Number(page) || 1;
        limit = Number(limit) || 10;

        if (page < 0) page = 1;
        if (limit < 0) limit = 10;

        const skip = (page - 1) * limit;
        const [data, totalDoc] = await Promise.all([
            await this.model
                .find({ ...(search ?? {}) })
                .skip(skip)
                .limit(limit)
                .populate(populate ?? [])
                .sort(sort),
            this.model.countDocuments({ ...(search ?? {}) }),
        ]);
        const totalPages = Math.ceil(totalDoc / limit);
        return { data, meta: { totalDoc, totalPages, page, limit } };
    };

    countDocuments = async ({
        filter = {},
        options = {},
    }: {
        filter?: QueryFilter<T>;
        options?: QueryOptions<T>;
    }) => {
        return await this.model
            .countDocuments(filter)
            .setOptions(options)
            .exec();
    };

    findOneAndUpdate = async ({
        update,
        filter,
        options = {},
    }: {
        update: UpdateQuery<T>;
        filter: QueryFilter<T>;
        options?: QueryOptions<T>;
    }) => {
        return await this.model.findOneAndUpdate(filter, update, options);
    };

    findById = async ({
        id,
        options = {},
    }: {
        id: string;
        options?: QueryOptions<T>;
    }) => {
        const { select, populate, session } = options;
        const query = this.model.findById(id, options);
        if (select) query.select(select);
        if (populate) query.populate(populate as PopulateOptions);
        if (session) query.session(session);
        return await query.exec();
    };

    updateOne = async ({
        filter,
        update,
        options = {},
    }: {
        filter: QueryFilter<T>;
        update: UpdateQuery<T>;
        options?: MongooseUpdateQueryOptions;
    }) => {
        return await this.model.updateOne(filter, update, options);
    };
    findByIdAndUpdate = async ({
        id,
        update,
        options = {},
    }: {
        id: Types.ObjectId;
        update: UpdateQuery<T>;
        options?: MongooseUpdateQueryOptions;
    }) => {
        return await this.model.findByIdAndUpdate(id, update, {
            new: true,
            runValidators: true,
            ...options,
        });
    };

    deleteOne = async ({
        filter,
        options = {},
    }: {
        filter: QueryFilter<T>;
        options?: QueryOptions<T>;
    }) => {
        return await this.model.deleteOne(filter).setOptions(options).exec();
    };
    deleteMany = async ({
        filter,
        options = {},
    }: {
        filter: QueryFilter<T>;
        options?: QueryOptions<T>;
    }) => {
        return await this.model.deleteMany(filter).setOptions(options).exec();
    };

    findOneAndDelete = async ({
        filter,
        options = {},
    }: {
        filter: QueryFilter<T>;
        options?: QueryOptions<T>;
    }) => {
        return await this.model.findOneAndDelete(filter, options);
    };
}
