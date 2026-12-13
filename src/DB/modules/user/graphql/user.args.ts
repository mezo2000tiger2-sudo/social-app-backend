import { GraphQLInt, GraphQLNonNull, GraphQLString } from "graphql";
import { UserGenderEnum } from "./user.type.js";

export const createUserArgs = {
    id: { type: new GraphQLNonNull(GraphQLInt) },
    name: { type: new GraphQLNonNull(GraphQLString) },
    age: { type: new GraphQLNonNull(GraphQLString) },
    gender: {
        type: UserGenderEnum,
    },
};
