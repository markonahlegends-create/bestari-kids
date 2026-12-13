export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];
export type WorkPhoto = { id: string; user_id: string; submission_id: string | null; path: string; verified: boolean; deleting: boolean; width: number | null; height: number | null; bytes: number | null; created_at: string };
export type ParticipantApplication = { id: string; owner_id: string; full_name: string; guardian_name: string; relationship: string; school: string; school_level: string; grade: string; status: string; created_at: string; submitted_at: string | null; reviewed_at: string | null; note: string };
export type AccountRole = "member" | "admin";
export type SubmissionCategory = "Puisi" | "Cerpen" | "Jurnalistik" | "Visual Art" | "Gambar Mewarnai" | "Komik" | "Poster";
export type SubmissionStatus = "pending" | "approved" | "rejected";

export type Database = {
  public: {
    Tables: {
      participant_applications: { Row: ParticipantApplication; Insert: never; Update: never; Relationships: [] };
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
          account_type?: string;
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
          participant_id?: string | null;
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
      magazine_articles: {Row: import("../magazine").MagazineArticle;Relationships:[]};
      published_editorial: { Row: { id:string; title:string; rubric:string; body:string; updated_at:string }; Relationships: [] };
      published_intake_settings: { Row: {form_url:string}; Relationships: [] };
      active_sponsors: { Row: { id:string; sponsor:string; title:string; body:string; link:string; image_path:string|null; placements:string[] }; Relationships: [] };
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
      record_editorial_visit:{Args:{session_key:string;page_path:string;source_kind:string;device_kind:string;heartbeat:boolean};Returns:undefined};
      admin_editorial_analytics:{Args:{period_days:number};Returns:Json};
      manage_magazine: {Args:{action:string;details?:Json;record_id?:string|null};Returns:Json};
      save_sponsor_banner: {Args:{details:Json;record_id?:string|null};Returns:string};
      submit_public_partnership: {Args:{organization:string;contact_name:string;contact_email:string;message:string;visitor_id:string};Returns:string};
      admin_partnerships: {Args:{page_offset?:number};Returns:Json};
      configure_google_form: {Args:{form_url:string;form_id:string};Returns:string};
      admin_form_inbox: {Args:{page_offset?:number};Returns:Json};
      review_form_submission: {Args:{record_id:string;new_status:string;review_note:string;guardian_verified:boolean};Returns:undefined};

      send_partnership: { Args: { organization:string; message:string }; Returns:string };
      admin_workspace: { Args: { section:string; search_text?:string; page_offset?:number }; Returns:Json };
      delete_admin_content: { Args: {section:string;record_id:string}; Returns: undefined };
      save_admin_content: { Args: { section:string; details:Json; record_id?:string|null }; Returns:string };
      save_participant: { Args: { details: Json; application_id?: string | null }; Returns: string };
      submit_participant: { Args: { application_id: string; consent_confirmed: boolean }; Returns: undefined };
      review_participant: { Args: { application_id: string; decision: string; review_note?: string }; Returns: undefined };
      withdraw_participant: { Args: { application_id: string }; Returns: undefined };
      reader_interact: { Args: {target:string;visitor:string;action:string;message?:string}; Returns: Json };
      reader_status: { Args: {target:string;visitor:string}; Returns: Json };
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
