import { GraphQLContext } from "../types";
import { LinkSort } from "../types";

export const resolvers = {
  Query: {
    healthz: () => true,

    links: async (
      _parent: any,
      args: { sort?: LinkSort; limit?: number; offset?: number },
      context: GraphQLContext
    ) => {
      const { sort = LinkSort.HOT, limit = 20, offset = 0 } = args;

      let query = context.supabase
        .from("links")
        .select(
          `
          *,
          author:users!user_id(*),
          votes(value),
          comments(*, author:users(*))
        `
        )
        .range(offset, offset + limit - 1);

      if (sort === LinkSort.NEW) {
        query = query.order("created_at", { ascending: false });
      }

      let { data, error } = await query;

      if (error) {
        console.error("Error fetching links:", error);
        throw new Error("Failed to fetch links");
      }

      return data;
    },

    link: async (
      _parent: any,
      args: { id: string },
      context: GraphQLContext
    ) => {
      const { data, error } = await context.supabase
        .from("links")
        .select(
          `
          *,
          author:users!user_id(*),
          votes(value),
          comments(*, author:users(*))
        `
        )
        .eq("id", args.id)
        .single();

      if (error) {
        console.error("Error fetching link:", error);
        return null;
      }

      return data;
    },

    me: async (_parent: any, _args: any, context: GraphQLContext) => {
      if (!context.user) {
        return null;
      }

      const { data, error } = await context.supabase
        .from("users")
        .select("*")
        .eq("id", context.user.id)
        .single();

      if (error) {
        console.error("Error fetching user:", error);
        return null;
      }

      return data;
    },
  },

  User: {
    createdAt: (parent: any) => parent.created_at,
  },

  Link: {
    author: (parent: any) => parent.author,

    voteScore: (parent: any) => {
      if (!parent.votes || parent.votes.length === 0) return 0;
      return parent.votes.reduce(
        (sum: number, vote: any) => sum + vote.value,
        0
      );
    },

    hotScore: (parent: any) => {
      const ageHours =
        (Date.now() - new Date(parent.created_at).getTime()) / (1000 * 60 * 60);

      const voteScore = parent.votes
        ? parent.votes.reduce((sum: number, vote: any) => sum + vote.value, 0)
        : 0;

      return voteScore / (ageHours + 2);
    },

    comments: (parent: any) => parent.comments || [],
  },

  Comment: {
    author: (parent: any) => parent.author,
  },

  Mutation: {
    createLink: async (
      _parent: any,
      args: { title: string; url: string; description?: string },
      context: GraphQLContext
    ) => {
      if (!context.user) {
        throw new Error("You must be logged in to create a link");
      }

      const { data, error } = await context.supabase
        .from("links")
        .insert({
          title: args.title,
          url: args.url,
          description: args.description,
          user_id: context.user.id,
        })
        .select(
          `
          *,
          author:users!user_id(*),
          votes(value),
          comments(*, author:users(*))
        `
        )
        .single();

      if (error) {
        console.error("Error creating link:", error);
        throw new Error("Failed to create link");
      }

      return data;
    },

    vote: async (
      _parent: any,
      args: { linkId: string; value: "UP" | "DOWN" },
      context: GraphQLContext
    ) => {
      if (!context.user) {
        throw new Error("You must be logged in to vote");
      }

      const voteValue = args.value === "UP" ? 1 : -1;

      const { error } = await context.supabase.from("votes").upsert(
        {
          link_id: args.linkId,
          user_id: context.user.id,
          value: voteValue,
        },
        {
          onConflict: "link_id,user_id",
        }
      );

      if (error) {
        console.error("Error voting:", error);
        return false;
      }

      return true;
    },

    addComment: async (
      _parent: any,
      args: { linkId: string; text: string },
      context: GraphQLContext
    ) => {
      if (!context.user) {
        throw new Error("You must be logged in to comment");
      }

      const { data, error } = await context.supabase
        .from("comments")
        .insert({
          link_id: args.linkId,
          user_id: context.user.id,
          text: args.text,
        })
        .select(
          `
          *,
          author:users(*)
        `
        )
        .single();

      if (error) {
        console.error("Error adding comment:", error);
        throw new Error("Failed to add comment");
      }

      return data;
    },
  },
};
