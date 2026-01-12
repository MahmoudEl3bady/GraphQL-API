import db from "../db";
import { LinkSort } from "../types";

export const resolvers = {
  Query: {
    healthz: () => true,

    links: async (
      _parent: any,
      args: { sort?: LinkSort; limit?: number; offset?: number }
    ) => {
      const { sort = LinkSort.HOT, limit = 20, offset = 0 } = args;

      let query = db
        .from("links")
        .select("*")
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

    link: async (_parent: any, args: { id: string }) => {
      const { data, error } = await db
        .from("links")
        .select("*")
        .eq("id", args.id)
        .single();

      if (error) {
        console.error("Error fetching link:", error);
        return null;
      }

      return data;
    },
  },

  Link: {
    author: async (parent: any) => {
      const { data, error } = await db
        .from("users")
        .select("*")
        .eq("id", parent.user_id)
        .single();

      if (error) {
        console.error("Error fetching user:", error);
        throw new Error("Failed to fetch author");
      }

      return data;
    },

    voteScore: async (parent: any) => {
      const { data, error } = await db
        .from("votes")
        .select("value")
        .eq("link_id", parent.id);

      if (error) return 0;

      return data.reduce((sum, vote) => sum + vote.value, 0);
    },

    hotScore: async (parent: any) => {
      const ageHours =
        (Date.now() - new Date(parent.created_at).getTime()) / (1000 * 60 * 60);

      const { data } = await db
        .from("votes")
        .select("value")
        .eq("link_id", parent.id);

      const voteScore = data?.reduce((sum, vote) => sum + vote.value, 0) || 0;

      return voteScore / (ageHours + 2);
    },

    comments: async (parent: any) => {
      const { data, error } = await db
        .from("comments")
        .select("*")
        .eq("link_id", parent.id)
        .order("created_at", { ascending: false });

      if (error) return [];

      return data;
    },
  },

  Comment: {
    author: async (parent: any) => {
      const { data, error } = await db
        .from("users")
        .select("*")
        .eq("id", parent.user_id)
        .single();

      if (error) throw new Error("Failed to fetch comment author");

      return data;
    },
  },

  Mutation: {
    createLink: async (
      _parent: any,
      args: { title: string; url: string; description?: string },
      context: any
    ) => {
      const userId = "9b447f29-e51a-4213-8c01-aec2b1bdbe84";

      const { data, error } = await db
        .from("links")
        .insert({
          title: args.title,
          url: args.url,
          description: args.description,
          user_id: userId,
        })
        .select()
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
      context: any
    ) => {
      const voteValue = args.value === "UP" ? 1 : -1;

      const userId = "9b447f29-e51a-4213-8c01-aec2b1bdbe84";

      const { error } = await db.from("votes").upsert(
        {
          link_id: args.linkId,
          user_id: userId,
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
      context: any
    ) => {
      const userId = "9b447f29-e51a-4213-8c01-aec2b1bdbe84";

      const { data, error } = await db
        .from("comments")
        .insert({
          link_id: args.linkId,
          user_id: userId,
          text: args.text,
        })
        .select()
        .single();

      if (error) {
        console.error("Error adding comment:", error);
        throw new Error("Failed to add comment");
      }

      return data;
    },
  },
};
