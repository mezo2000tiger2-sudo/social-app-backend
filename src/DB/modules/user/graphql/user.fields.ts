import {
    GraphQLError,
    GraphQLList,
    GraphQLNonNull,
    GraphQLString,
} from "graphql";
import {  UserType } from "./user.type.js";
import { createUserArgs } from "./user.args.js";
import { Validation_gql } from "../../../../common/middleware/validation.js";
import { getuserSchema } from "../user.validation.js";
import { decoded_and_fetch_user } from "../../../../common/middleware/authentecation.js";

const users = [
    { id: 1, name: "ahmed", age: "20", gender: "male" },
    { id: 2, name: "ali", age: "22", gender: "male" },
    { id: 3, name: "mohamed", age: "25", gender: "male" },
];

export default class UserFields {
    constructor() {}

    query = () => {
        return {
            getUser: {
                type: UserType,
                args:{
                    authorization:{type:new GraphQLNonNull(GraphQLString)}
                },

                resolve: async(parent: any, args: any,context:any) => {
                    await Validation_gql(getuserSchema,args)
                    const {user}=await decoded_and_fetch_user(args.authorization)
                    return  user
                },
            },
            getUsers: {
                type: new GraphQLList(
                    UserType,
                ),
                resolve: (parent: any, args: any) => {
                    return users;
                },
            },
        };
    };
    mutation = () => {
        return {
            createUser: {
                type: UserType,
                args: createUserArgs,
                resolve: (parent:any, args:any, context:any) => {
                    const { id, name, age, gender } = args;
                    const userExists = users.find((user) => user.id === id);
                    if (userExists) {
                        throw new GraphQLError(
                            `User with id ${id} already exists.`,
                            {
                                extensions: {
                                    code: "USER_ALREADY_EXISTS",
                                    http: {
                                        status: 409,
                                    },
                                },
                            },
                        );
                    }
                    users.push({ id, name, age, gender });
                    return { id, name, age, gender };
                },
            },
        };
    };
}
