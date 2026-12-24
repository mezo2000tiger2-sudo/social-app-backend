"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DBRepository = void 0;
class DBRepository {
    model;
    constructor(model) {
        this.model = model;
    }
    create = async (data) => {
        return await this.model.create([data]);
    };
    findOne = async ({ filter, options = {}, projection, }) => {
        const { limit, skip, sort, lean, populate, select, session } = options;
        const query = this.model.findOne(filter);
        if (limit)
            query.limit(limit);
        if (skip)
            query.skip(skip);
        if (sort)
            query.sort(sort);
        if (select)
            query.select(select);
        if (projection)
            query.select(projection);
        if (lean)
            query.lean();
        if (populate)
            query.populate(populate);
        if (session)
            query.session(session);
        return query.exec();
    };
    find = async ({ filter = {}, options = {}, projection, }) => {
        const { limit, skip, sort, lean, populate, select, session } = options;
        const query = this.model.find(filter);
        if (limit)
            query.limit(limit);
        if (skip)
            query.skip(skip);
        if (sort)
            query.sort(sort);
        if (select)
            query.select(select);
        if (projection)
            query.select(projection);
        if (lean)
            query.lean();
        if (populate)
            query.populate(populate);
        if (session)
            query.session(session);
        return query.exec();
    };
    paginate = async ({ page = 1, limit = 10, populate, sort, search, }) => {
        page = Number(page) || 1;
        limit = Number(limit) || 10;
        if (page < 0)
            page = 1;
        if (limit < 0)
            limit = 10;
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
    countDocuments = async ({ filter = {}, options = {}, }) => {
        return await this.model
            .countDocuments(filter)
            .setOptions(options)
            .exec();
    };
    findOneAndUpdate = async ({ update, filter, options = {}, }) => {
        return await this.model.findOneAndUpdate(filter, update, options);
    };
    findById = async ({ id, options = {}, }) => {
        const { select, populate, session } = options;
        const query = this.model.findById(id, options);
        if (select)
            query.select(select);
        if (populate)
            query.populate(populate);
        if (session)
            query.session(session);
        return await query.exec();
    };
    updateOne = async ({ filter, update, options = {}, }) => {
        return await this.model.updateOne(filter, update, options);
    };
    findByIdAndUpdate = async ({ id, update, options = {}, }) => {
        return await this.model.findByIdAndUpdate(id, update, {
            new: true,
            runValidators: true,
            ...options,
        });
    };
    deleteOne = async ({ filter, options = {}, }) => {
        return await this.model.deleteOne(filter).setOptions(options).exec();
    };
    deleteMany = async ({ filter, options = {}, }) => {
        return await this.model.deleteMany(filter).setOptions(options).exec();
    };
    findOneAndDelete = async ({ filter, options = {}, }) => {
        return await this.model.findOneAndDelete(filter, options);
    };
}
exports.DBRepository = DBRepository;
//# sourceMappingURL=db.repository.js.map