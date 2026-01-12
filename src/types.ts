import { SupabaseClient, User } from "@supabase/supabase-js";

export interface UserRow {
  id: string;
  username: string;
  created_at: string;
}

export interface LinkRow {
  id: string;
  title: string;
  url: string;
  description: string | null;
  user_id: string;
  created_at: string;
}

export interface VoteRow {
  id: string;
  link_id: string;
  user_id: string;
  value: 1 | -1;
  created_at: string;
}

export interface CommentRow {
  id: string;
  link_id: string;
  user_id: string;
  text: string;
  created_at: string;
}

export enum LinkSort {
  HOT,
  NEW,
}

export interface GraphQLContext {
  supabase: SupabaseClient;
  user: User | null;
  timestamp: string;
}
