import { makeExecutableSchema } from "@graphql-tools/schema";
import type { User, Post } from "../types.js";

const typeDefs = `
  type User {
    id: ID!
    name: String!
    email: String!
  }

  type Post {
    id: ID!
    title: String!
    content: String!
    author: User!
  }

  type Query {
    hello: String!
    users: [User!]!
    user(id: ID!): User
    posts: [Post!]!
  }

  type Mutation {
    createPost(title: String!, content: String!, authorId: ID!): Post!
    createUser(): String!
  }
`;

const users: User[] = [
  { id: "1", name: "Alice", email: "alice@example.com" },
  { id: "2", name: "Bob", email: "bob@example.com" },
];

const posts: Post[] = [
  {
    id: "p1",
    title: "First post",
    content: "Hello graphql-http world!",
    authorId: "1",
  },
];

const resolvers = {
  Query: {
    hello: () => "Hello from graphql-http  TypeScript! ",
    users: () => users.slice(0, 1),
    user: (_: unknown, { id }: { id: string }) =>
      users.find((u) => u.id === id) || null,
    posts: () => posts,
  },

  Post: {
    author: (post: Post) => users.find((u) => u.id === post.authorId),
  },

  Mutation: {
    createPost: (
      _: unknown,
      args: { title: string; content: string; authorId: string }
    ) => {
      const newPost: Post = {
        id: "p" + (posts.length + 1),
        ...args,
      };
      posts.push(newPost);
      return newPost;
    },
    createUser: () => console.log("Creating User successfully"),
  },
};

export const schema = makeExecutableSchema({
  typeDefs,
  resolvers,
});
