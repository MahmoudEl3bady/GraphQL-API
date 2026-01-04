import { calculateHotScore, comments, links, users, votes } from "./schema";
import { Comment, Link, User, Vote } from "../types";

export const resolvers = {
  Query: {
    healthz: () => "GQL API Working successfully!",
    links: (_: unknown, { sort }: { sort?: "hot" | "new" }) => {
      const sorted = [...links];
      if (sort === "new") {
        sorted.sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
      } else {
        sorted.sort((a, b) => b.hotScore - a.hotScore);
      }
      return sorted;
    },
    link: (_: unknown, { id }: { id: string }) =>
      links.find((l) => l.id === id) ?? null,
    user: (_: unknown, { username }: { username: string }) => {
      return users.find((u: User) => u.username === username) ?? null;
    },
  },

  Link: {
    voteScore: (parent: Link) =>
      votes
        .filter((v) => v.linkId === parent.id)
        .reduce((sum, v) => sum + v.value, 0),
    hotScore: (parent: Link) => calculateHotScore(parent),
    votes: (parent: Link) => votes.filter((v) => v.linkId === parent.id),
    comments: (parent: Link) => comments.filter((c) => c.linkId === parent.id),
  },

  Mutation: {
    createLink: (
      _: unknown,
      args: { title: string; url: string; description?: string }
    ) => {
      const newLink: Link = {
        id: Date.now().toString(),
        title: args.title,
        url: args.url,
        description: args.description ?? null,
        createdAt: new Date().toISOString(),
        voteScore: 0,
        hotScore: 0,
      };
      links.push(newLink);
      return newLink;
    },

    vote: (
      _: unknown,
      {
        linkId,
        value,
        voterId,
      }: { linkId: string; value: 1 | -1; voterId: string }
    ) => {
      const existing = votes.find(
        (v) => v.linkId === linkId && v.voterId === voterId
      );
      if (existing) throw new Error("Already voted");

      const newVote: Vote = {
        id: Date.now().toString(),
        linkId,
        value,
        voterId,
      };
      votes.push(newVote);

      const link = links.find((l) => l.id === linkId);
      if (link) {
        link.voteScore = votes
          .filter((v) => v.linkId === linkId)
          .reduce((sum, v) => sum + v.value, 0);
        link.hotScore = calculateHotScore(link);
      }
      return link ?? null;
    },

    addComment: (
      _: unknown,
      { linkId, text }: { linkId: string; text: string }
    ) => {
      const newComment: Comment = {
        id: Date.now().toString(),
        linkId,
        text,
        createdAt: new Date().toISOString(),
      };
      comments.push(newComment);
      return newComment;
    },
    createUser: (
      _: unknown,
      { username, email }: { username: string; email: string }
    ) => {
      const userId = (Math.random() * 40490).toString();
      const newUser: User = {
        id: userId,
        username: username,
        email: email,
        createdAt: new Date().toISOString(),
      };
      users.push(newUser);
      return newUser;
    },
  },
};
