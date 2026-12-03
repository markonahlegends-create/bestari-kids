export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];
export type WorkPhoto = { id: string; user_id: string; submission_id: string | null; path: string; verified: boolean; deleting: boolean; width: number | null; height: number | null; bytes: number | null; created_at: string };
export type AccountRole = "member" | "admin";
export type SubmissionCategory = "Puisi" | "Cerpen" | "Jurnalistik" | "Visual Art" | "Gambar Mewarnai";
export type SubmissionStatus = "pending" | "approved" | "rejected";

export type Database = {
  public: {
    Tables: {
      work_photos: { Row: WorkPhoto; Insert: never; Update: never; Relationships: [] };
      notifications: {
        Row: { id: string; user_id: string; submission_id: string | null; title: string; message: string; created_at: string; read_at: string | null };
        Insert: never;
        Update: { read_at?: string | null };
        Relationships: [];
      };
      profiles: {
        Row: {
          id: string;
          alias: string;
          role: AccountRole;
          created_at: string;
        };
        Insert: {
          id: string;
          alias: string;
          role?: AccountRole;
          created_at?: string;
        };
        Update: {
          alias?: string;
        };
        Relationships: [];
      };
      submissions: {
        Row: {
          id: string;
          user_id: string;
          work_package: Json | null;
          category: SubmissionCategory;
          title: string;
          content: string;
          status: SubmissionStatus;
          is_public: boolean;
          reviewer_note: string | null;
          reviewer_id: string | null;
          reviewed_at: string | null;
          created_at: string;
          published_at: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          category: SubmissionCategory;
          title: string;
          content: string;
          status?: SubmissionStatus;
          is_public?: boolean;
          reviewer_note?: string | null;
          reviewer_id?: string | null;
          reviewed_at?: string | null;
          created_at?: string;
          published_at?: string | null;
        };
        Update: {
          status?: SubmissionStatus;
          is_public?: boolean;
          reviewer_note?: string | null;
          reviewer_id?: string | null;
          reviewed_at?: string | null;
          published_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "submissions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "submissions_reviewer_id_fkey";
            columns: ["reviewer_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      published_work_photos: { Row: { work_id: string; photo_id: string; path: string; title: string; label: string; item_order: number; photo_order: number }; Relationships: [] };
      published_works: {
        Row: {
          id: string;
          category: SubmissionCategory;
          title: string;
          content: string;
          published_at: string;
          author_alias: string;
        };
        Relationships: [];
      };
    };
    Functions: {
      interact_work: { Args: { target: string; action: string; message?: string }; Returns: Json };
      read_work_interactions: { Args: { target: string; page_offset?: number }; Returns: Json };
      review_work_comment: { Args: { comment_id: string; decision: string; review_note?: string }; Returns: undefined };
      comment_review_queue: { Args: { queue_status?: string; page_offset?: number }; Returns: Json };
      my_interaction_points: { Args: Record<PropertyKey, never>; Returns: Json };
      my_work_points: { Args: { history_offset?: number }; Returns: Json };
      reserve_work_photo: { Args: Record<PropertyKey, never>; Returns: WorkPhoto };
      submit_work_package: { Args: { package: Json; revision_id?: string | null }; Returns: string };
      report_pilot_error: { Args: { error_code: string; page_path: string }; Returns: undefined };
      pilot_error_summary: { Args: Record<PropertyKey, never>; Returns: { code: string; path: string; occurrences: number; last_seen: string }[] };
      resubmit_revision: {
        Args: { work_id: string; new_title: string; new_content: string; new_category: string };
        Returns: string;
      };
      is_bestari_admin: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
