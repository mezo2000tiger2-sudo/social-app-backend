import { GraphQLEnumType, GraphQLInt, GraphQLNonNull, GraphQLObjectType, GraphQLString } from "graphql";

export const UserType = new GraphQLObjectType({
    name: "getUser",
    fields: {
        _id: { type: GraphQLString },
        fName: { type: GraphQLString },
        lName: { type: GraphQLString },
        email: { type: GraphQLString },
        age: { type: GraphQLString },
        gender: { type: GraphQLString },
    },
});
export const UserGenderEnum = new GraphQLNonNull(
    new GraphQLEnumType({
        name: "createUserEnum",
        values: {
            male: { value: "male" },
            female: { value: "female" },
        },
    }),
);
