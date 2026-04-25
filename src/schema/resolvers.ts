import { GraphQLContext } from "../types";
import { LinkSort } from "../types";

export const resolvers = {
  Query: {
    healthz: () => true,

    links: async (
      _parent: any,
      args: { sort?: LinkSort; limit?: number; offset?: number },
      context: GraphQLContext,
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
        `,
        )
        .range(offset, offset + limit - 1);

      if (sort === LinkSort.NEW) {
        query = query.order("created_at", { ascending: false });
      } else {
        query = query.order("created_at", { ascending: false });
      }

      const { data: links, error } = await query;

      if (error) {
        console.error("Error fetching links:", error);
        throw new Error("Failed to fetch links");
      }

      if (sort === LinkSort.HOT && links) {
        links.sort((a, b) => {
          const scoreA = calculateHotScore(a);
          const scoreB = calculateHotScore(b);
          return scoreB - scoreA;
        });
      }

      return links;
    },

    link: async (
      _parent: any,
      args: { id: string },
      context: GraphQLContext,
    ) => {
      const { data, error } = await context.supabase
        .from("links")
        .select(
          `
          *,
          author:users!user_id(*),
          votes(value),
          comments(*, author:users(*))
        `,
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
    async foundLinks(
      _parent: any,
      _args: { title: string },
      context: GraphQLContext,
    ) {
      const { title } = _args;
      if (!context.user) {
        throw new Error("You must be logged in to search for links!");
      }

      const { data: links, error } = await context.supabase
        .from("links")
        .select("*");

      const result = links?.filter((lnk) => lnk.title.includes(title));
      return result;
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
        0,
      );
    },

    createdAt: (parent: any) => parent.created_at,

    hotScore: (parent: any) => {
      return calculateHotScore(parent);
    },

    comments: (parent: any) => parent.comments || [],
  },

  Comment: {
    author: (parent: any) => parent.author,
    createdAt: (parent: any) => parent.created_at,
  },

  Mutation: {
    createLink: async (
      _parent: any,
      args: { title: string; url: string; description?: string },
      context: GraphQLContext,
    ) => {
      if (!context.user) {
        throw new Error("You must be logged in to create a link");
      }

      // Validate URL
      try {
        new URL(args.url);
      } catch {
        throw new Error("Invalid URL format");
      }

      const { data, error } = await context.supabase
        .from("links")
        .insert({
          title: args.title,
          url: args.url,
          description: args.description || null,
          user_id: context.user.id,
        })
        .select(
          `
          *,
          author:users!user_id(*),
          votes(value),
          comments(*, author:users(*))
        `,
        )
        .single();

      if (error) {
        console.error("Error creating link:", error);
        throw new Error("Failed to create link");
      }

      return data;
    },

    updateLink: async (
      _parent: any,
      args: {
        linkId: string;
        title?: string;
        url?: string;
        description?: string;
      },
      context: GraphQLContext,
    ) => {
      if (!context.user) {
        throw new Error("You must be logged in to update a link");
      }

      const { data: existingLink, error: fetchError } = await context.supabase
        .from("links")
        .select("*")
        .eq("id", args.linkId)
        .eq("user_id", context.user.id)
        .single();

      if (fetchError || !existingLink) {
        throw new Error(
          "Link not found or you don't have permission to update it",
        );
      }

      const updateData: any = {};
      if (args.title !== undefined) updateData.title = args.title;
      if (args.url !== undefined) {
        try {
          new URL(args.url);
          updateData.url = args.url;
        } catch {
          throw new Error("Invalid URL format");
        }
      }
      if (args.description !== undefined)
        updateData.description = args.description;

      const { data, error } = await context.supabase
        .from("links")
        .update(updateData)
        .eq("id", args.linkId)
        .select(
          `
          *,
          author:users!user_id(*),
          votes(value),
          comments(*, author:users(*))
        `,
        )
        .single();

      if (error) {
        console.error("Error updating link:", error);
        throw new Error("Failed to update link");
      }

      return data;
    },

    deleteLink: async (
      _parent: any,
      args: { linkId: string },
      context: GraphQLContext,
    ) => {
      if (!context.user) {
        throw new Error("You must be logged in to delete a link");
      }

      const { data: existingLink, error: fetchError } = await context.supabase
        .from("links")
        .select(
          `
          *,
          author:users!user_id(*),
          votes(value),
          comments(*, author:users(*))
        `,
        )
        .eq("id", args.linkId)
        .eq("user_id", context.user.id)
        .single();

      if (fetchError || !existingLink) {
        throw new Error(
          "Link not found or you don't have permission to delete it",
        );
      }

      await context.supabase.from("votes").delete().eq("link_id", args.linkId);
      await context.supabase
        .from("comments")
        .delete()
        .eq("link_id", args.linkId);

      const { error: deleteError } = await context.supabase
        .from("links")
        .delete()
        .eq("id", args.linkId);

      if (deleteError) {
        console.error("Error deleting link:", deleteError);
        throw new Error("Failed to delete link");
      }

      return existingLink;
    },

    updateComment: async (
      _parent: any,
      args: { commentId: string; text: string },
      context: GraphQLContext,
    ) => {
      if (!context.user) {
        throw new Error("You must be logged in to update a comment");
      }

      const { data: existingComment, error: fetchError } =
        await context.supabase
          .from("comments")
          .select("*")
          .eq("id", args.commentId)
          .eq("user_id", context.user.id)
          .single();

      if (fetchError || !existingComment) {
        throw new Error(
          "Comment not found or you don't have permission to update it",
        );
      }

      const { data, error } = await context.supabase
        .from("comments")
        .update({ text: args.text })
        .eq("id", args.commentId)
        .select(
          `
          *,
          author:users!user_id(*)
        `,
        )
        .single();

      if (error) {
        console.error("Error updating comment:", error);
        throw new Error("Failed to update comment");
      }

      return data;
    },

    deleteComment: async (
      _parent: any,
      args: { commentId: string },
      context: GraphQLContext,
    ) => {
      if (!context.user) {
        throw new Error("You must be logged in to delete a comment");
      }

      const { data: existingComment, error: fetchError } =
        await context.supabase
          .from("comments")
          .select(
            `
          *,
          author:users!user_id(*)
        `,
          )
          .eq("id", args.commentId)
          .eq("user_id", context.user.id)
          .single();

      if (fetchError || !existingComment) {
        throw new Error(
          "Comment not found or you don't have permission to delete it",
        );
      }

      const { error: deleteError } = await context.supabase
        .from("comments")
        .delete()
        .eq("id", args.commentId);

      if (deleteError) {
        console.error("Error deleting comment:", deleteError);
        throw new Error("Failed to delete comment");
      }

      return existingComment;
    },

    vote: async (
      _parent: any,
      args: { linkId: string; value: "UP" | "DOWN" },
      context: GraphQLContext,
    ) => {
      if (!context.user) {
        throw new Error("You must be logged in to vote");
      }

      const { data: link, error: linkError } = await context.supabase
        .from("links")
        .select("id")
        .eq("id", args.linkId)
        .single();

      if (linkError || !link) {
        throw new Error("Link not found");
      }

      const { data: userLink, error: userLinkError } = await context.supabase
        .from("links")
        .select("user_id")
        .eq("id", args.linkId)
        .eq("user_id", context.user.id)
        .single();

      if (!userLinkError && userLink) {
        throw new Error("You cannot vote on your own link");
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
        },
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
      context: GraphQLContext,
    ) => {
      if (!context.user) {
        throw new Error("You must be logged in to comment");
      }

      const { data: link, error: linkError } = await context.supabase
        .from("links")
        .select("id")
        .eq("id", args.linkId)
        .single();

      if (linkError || !link) {
        throw new Error("Link not found");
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
          author:users!user_id(*)
        `,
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

function calculateHotScore(link: any): number {
  const ageHours =
    (Date.now() - new Date(link.created_at).getTime()) / (1000 * 60 * 60);

  const voteScore = link.votes
    ? link.votes.reduce((sum: number, vote: any) => sum + vote.value, 0)
    : 0;

  const order = Math.log10(Math.max(Math.abs(voteScore), 1));
  const sign = voteScore > 0 ? 1 : voteScore < 0 ? -1 : 0;
  const seconds = ageHours * 3600;

  return sign * order + seconds / 45000;
}
