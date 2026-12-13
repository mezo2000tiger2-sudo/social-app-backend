import {
    GraphQLEnumType,
    GraphQLError,
    GraphQLInt,
    GraphQLList,
    GraphQLNonNull,
    GraphQLObjectType,
    GraphQLSchema,
    GraphQLString,
} from "graphql";
import UserFields from "../user/graphql/user.fields.js";
const userFields = new UserFields();
const users = [
    { id: 1, name: "ahmed", age: "20", gender: "male" },
    { id: 2, name: "ali", age: "22", gender: "male" },
    { id: 3, name: "mohamed", age: "25", gender: "male" },
];
export const graphql_schema = new GraphQLSchema({
    query: new GraphQLObjectType({
        name: "query",
        fields: {
            ...userFields.query(),
        },
    }),
    mutation: new GraphQLObjectType({
        name: "mutation",
        fields: {
            ...userFields.mutation(), 
        },
    }),
});
