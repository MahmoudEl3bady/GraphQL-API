import { makeExecutableSchema } from "@graphql-tools/schema";
import { Comment, Link, User, Vote } from "../types";
import { typeDefs } from "./typeDefs";
import { resolvers } from "./resolvers";

export let users: User[] = [
  {
    id: "12",
    email: "melabdy@gm.com",
    username: "mah",
    createdAt: "12999999999991",
  },
];
export let links: Link[] = [];
export let votes: Vote[] = [];
export let comments: Comment[] = [];

//TODO: move to utils.ts
export const calculateHotScore = (link: Link): number => {
  const ageHours =
    (Date.now() - new Date(link.createdAt).getTime()) / (1000 * 60 * 60);
  return link.voteScore / (ageHours + 2);
};

export const schema = makeExecutableSchema({ typeDefs, resolvers });
