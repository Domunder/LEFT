export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      creator_codes: {
        Row: {
          active: boolean
          code: string
          commission_percent: number
          contact: string | null
          created_at: string
          creator_name: string
          discount_percent: number
          ends_at: string | null
          kind: string
          starts_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          code: string
          commission_percent?: number
          contact?: string | null
          created_at?: string
          creator_name: string
          discount_percent?: number
          ends_at?: string | null
          kind?: string
          starts_at?: string
        }
        Update: {
          active?: boolean
          code?: string
          commission_percent?: number
          contact?: string | null
          created_at?: string
          creator_name?: string
          discount_percent?: number
          ends_at?: string | null
          kind?: string
          starts_at?: string
        }
        Relationships: []
      }
      event_members: {
        Row: {
          display_name: string
          event_id: string
          joined_at: string
          role: Database["public"]["Enums"]["member_role"]
          shots_taken: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          display_name: string
          event_id: string
          joined_at?: string
          role?: Database["public"]["Enums"]["member_role"]
          shots_taken?: number
          user_id: string
        }
        Update: {
          display_name?: string
          event_id?: string
          joined_at?: string
          role?: Database["public"]["Enums"]["member_role"]
          shots_taken?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_members_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "creator_code_sales"
            referencedColumns: ["event_id"]
          },
          {
            foreignKeyName: "event_members_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      event_missions: {
        Row: {
          body: string
          created_at: string
          event_id: string
          id: string
          person_id: string | null
          seq: number
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          event_id: string
          id?: string
          person_id?: string | null
          seq?: never
        }
        Update: {
          body?: string
          created_at?: string
          event_id?: string
          id?: string
          person_id?: string | null
          seq?: never
        }
        Relationships: [
          {
            foreignKeyName: "event_missions_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "creator_code_sales"
            referencedColumns: ["event_id"]
          },
          {
            foreignKeyName: "event_missions_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_missions_event_id_person_id_fkey"
            columns: ["event_id", "person_id"]
            isOneToOne: false
            referencedRelation: "mission_people"
            referencedColumns: ["event_id", "id"]
          },
        ]
      }
      events: {
        Row: {
          cover: string | null
          created_at: string
          creator_code: string | null
          demo: string | null
          developed_at: string | null
          ends_at: string
          event_type: Database["public"]["Enums"]["event_type"]
          guestbook: boolean
          host_id: string
          id: string
          invite_code: string
          look: Database["public"]["Enums"]["film_look"]
          max_members: number
          missions_per_guest: number | null
          name: string
          photo_access: string
          reveal_delay_hours: number | null
          reveal_mode: string
          roll_size: number | null
          starts_at: string | null
          status: Database["public"]["Enums"]["event_status"]
        }
        ComputedFields: never
        Insert: {
          cover?: string | null
          created_at?: string
          creator_code?: string | null
          demo?: string | null
          developed_at?: string | null
          ends_at: string
          event_type?: Database["public"]["Enums"]["event_type"]
          guestbook?: boolean
          host_id: string
          id?: string
          invite_code?: string
          look?: Database["public"]["Enums"]["film_look"]
          max_members: number
          missions_per_guest?: number | null
          name: string
          photo_access?: string
          reveal_delay_hours?: number | null
          reveal_mode?: string
          roll_size?: number | null
          starts_at?: string | null
          status?: Database["public"]["Enums"]["event_status"]
        }
        Update: {
          cover?: string | null
          created_at?: string
          creator_code?: string | null
          demo?: string | null
          developed_at?: string | null
          ends_at?: string
          event_type?: Database["public"]["Enums"]["event_type"]
          guestbook?: boolean
          host_id?: string
          id?: string
          invite_code?: string
          look?: Database["public"]["Enums"]["film_look"]
          max_members?: number
          missions_per_guest?: number | null
          name?: string
          photo_access?: string
          reveal_delay_hours?: number | null
          reveal_mode?: string
          roll_size?: number | null
          starts_at?: string | null
          status?: Database["public"]["Enums"]["event_status"]
        }
        Relationships: [
          {
            foreignKeyName: "events_creator_code_fkey"
            columns: ["creator_code"]
            isOneToOne: false
            referencedRelation: "creator_code_sales"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "events_creator_code_fkey"
            columns: ["creator_code"]
            isOneToOne: false
            referencedRelation: "creator_code_summary"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "events_creator_code_fkey"
            columns: ["creator_code"]
            isOneToOne: false
            referencedRelation: "creator_codes"
            referencedColumns: ["code"]
          },
        ]
      }
      guestbook_entries: {
        Row: {
          created_at: string
          event_id: string
          has_photo: boolean
          height: number | null
          id: string
          note: string | null
          status: string
          user_id: string
          width: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_id: string
          has_photo?: boolean
          height?: number | null
          id: string
          note?: string | null
          status?: string
          user_id: string
          width?: number | null
        }
        Update: {
          created_at?: string
          event_id?: string
          has_photo?: boolean
          height?: number | null
          id?: string
          note?: string | null
          status?: string
          user_id?: string
          width?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "guestbook_entries_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "creator_code_sales"
            referencedColumns: ["event_id"]
          },
          {
            foreignKeyName: "guestbook_entries_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      guestbook_reports: {
        Row: {
          author_id: string | null
          created_at: string
          entry_id: string | null
          event_id: string | null
          id: string
          note: string | null
          reason: string
          reporter_id: string | null
          resolution: string | null
          resolved_at: string | null
          storage_path: string | null
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          created_at?: string
          entry_id?: string | null
          event_id?: string | null
          id?: string
          note?: string | null
          reason?: string
          reporter_id?: string | null
          resolution?: string | null
          resolved_at?: string | null
          storage_path?: string | null
        }
        Update: {
          author_id?: string | null
          created_at?: string
          entry_id?: string | null
          event_id?: string | null
          id?: string
          note?: string | null
          reason?: string
          reporter_id?: string | null
          resolution?: string | null
          resolved_at?: string | null
          storage_path?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "guestbook_reports_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: false
            referencedRelation: "guestbook_entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "guestbook_reports_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "creator_code_sales"
            referencedColumns: ["event_id"]
          },
          {
            foreignKeyName: "guestbook_reports_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      join_notices: {
        Row: {
          batched: boolean
          claimed_at: string | null
          created_at: string
          due_at: string
          event_id: string
          guest_name: string
          id: string
          joined: number
          recipients: number | null
          sent_at: string | null
          skipped: string | null
        }
        ComputedFields: never
        Insert: {
          batched?: boolean
          claimed_at?: string | null
          created_at?: string
          due_at?: string
          event_id: string
          guest_name: string
          id?: string
          joined?: number
          recipients?: number | null
          sent_at?: string | null
          skipped?: string | null
        }
        Update: {
          batched?: boolean
          claimed_at?: string | null
          created_at?: string
          due_at?: string
          event_id?: string
          guest_name?: string
          id?: string
          joined?: number
          recipients?: number | null
          sent_at?: string | null
          skipped?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "join_notices_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "creator_code_sales"
            referencedColumns: ["event_id"]
          },
          {
            foreignKeyName: "join_notices_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      member_missions: {
        Row: {
          dealt_at: string
          event_id: string
          mission_id: string
          photo_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          dealt_at?: string
          event_id: string
          mission_id: string
          photo_id?: string | null
          user_id: string
        }
        Update: {
          dealt_at?: string
          event_id?: string
          mission_id?: string
          photo_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "member_missions_event_id_user_id_fkey"
            columns: ["event_id", "user_id"]
            isOneToOne: false
            referencedRelation: "event_members"
            referencedColumns: ["event_id", "user_id"]
          },
          {
            foreignKeyName: "member_missions_mission_id_fkey"
            columns: ["mission_id"]
            isOneToOne: false
            referencedRelation: "event_missions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "member_missions_photo_id_fkey"
            columns: ["photo_id"]
            isOneToOne: false
            referencedRelation: "photos"
            referencedColumns: ["id"]
          },
        ]
      }
      mission_people: {
        Row: {
          claimed_at: string | null
          claimed_by: string | null
          created_at: string
          event_id: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          claimed_at?: string | null
          claimed_by?: string | null
          created_at?: string
          event_id: string
          id?: string
          name: string
        }
        Update: {
          claimed_at?: string | null
          claimed_by?: string | null
          created_at?: string
          event_id?: string
          id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "mission_people_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "creator_code_sales"
            referencedColumns: ["event_id"]
          },
          {
            foreignKeyName: "mission_people_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          claimed_at: string | null
          created_at: string
          event_id: string
          id: string
          kind: Database["public"]["Enums"]["notification_kind"]
          recipients: number | null
          sent_at: string | null
          skipped: string | null
        }
        ComputedFields: never
        Insert: {
          claimed_at?: string | null
          created_at?: string
          event_id: string
          id?: string
          kind: Database["public"]["Enums"]["notification_kind"]
          recipients?: number | null
          sent_at?: string | null
          skipped?: string | null
        }
        Update: {
          claimed_at?: string | null
          created_at?: string
          event_id?: string
          id?: string
          kind?: Database["public"]["Enums"]["notification_kind"]
          recipients?: number | null
          sent_at?: string | null
          skipped?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "notifications_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "creator_code_sales"
            referencedColumns: ["event_id"]
          },
          {
            foreignKeyName: "notifications_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      photo_reports: {
        Row: {
          created_at: string
          event_id: string | null
          id: string
          photo_id: string | null
          photo_owner_id: string | null
          reason: string
          reporter_id: string | null
          resolution: string | null
          resolved_at: string | null
          storage_path: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_id?: string | null
          id?: string
          photo_id?: string | null
          photo_owner_id?: string | null
          reason?: string
          reporter_id?: string | null
          resolution?: string | null
          resolved_at?: string | null
          storage_path?: string | null
        }
        Update: {
          created_at?: string
          event_id?: string | null
          id?: string
          photo_id?: string | null
          photo_owner_id?: string | null
          reason?: string
          reporter_id?: string | null
          resolution?: string | null
          resolved_at?: string | null
          storage_path?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "photo_reports_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "creator_code_sales"
            referencedColumns: ["event_id"]
          },
          {
            foreignKeyName: "photo_reports_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "photo_reports_photo_id_fkey"
            columns: ["photo_id"]
            isOneToOne: false
            referencedRelation: "photos"
            referencedColumns: ["id"]
          },
        ]
      }
      photos: {
        Row: {
          blurhash: string | null
          created_at: string
          event_id: string
          height: number | null
          id: string
          status: Database["public"]["Enums"]["photo_status"]
          storage_path: string | null
          taken_at: string
          thumb_path: string | null
          user_id: string | null
          width: number | null
        }
        ComputedFields: never
        Insert: {
          blurhash?: string | null
          created_at?: string
          event_id: string
          height?: number | null
          id: string
          status?: Database["public"]["Enums"]["photo_status"]
          storage_path?: string | null
          taken_at?: string
          thumb_path?: string | null
          user_id?: string | null
          width?: number | null
        }
        Update: {
          blurhash?: string | null
          created_at?: string
          event_id?: string
          height?: number | null
          id?: string
          status?: Database["public"]["Enums"]["photo_status"]
          storage_path?: string | null
          taken_at?: string
          thumb_path?: string | null
          user_id?: string | null
          width?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "photos_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "creator_code_sales"
            referencedColumns: ["event_id"]
          },
          {
            foreignKeyName: "photos_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      purchases: {
        Row: {
          consumed_at: string | null
          consumed_by_event_id: string | null
          created_at: string
          currency: string | null
          environment: string
          id: string
          max_members: number | null
          price_cents: number | null
          product_id: string
          purchased_at: string
          store: string | null
          store_transaction_id: string
          upgrade_steps: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          consumed_at?: string | null
          consumed_by_event_id?: string | null
          created_at?: string
          currency?: string | null
          environment: string
          id?: string
          max_members?: number | null
          price_cents?: number | null
          product_id: string
          purchased_at: string
          store?: string | null
          store_transaction_id: string
          upgrade_steps?: number | null
          user_id: string
        }
        Update: {
          consumed_at?: string | null
          consumed_by_event_id?: string | null
          created_at?: string
          currency?: string | null
          environment?: string
          id?: string
          max_members?: number | null
          price_cents?: number | null
          product_id?: string
          purchased_at?: string
          store?: string | null
          store_transaction_id?: string
          upgrade_steps?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "purchases_consumed_by_event_id_fkey"
            columns: ["consumed_by_event_id"]
            isOneToOne: false
            referencedRelation: "creator_code_sales"
            referencedColumns: ["event_id"]
          },
          {
            foreignKeyName: "purchases_consumed_by_event_id_fkey"
            columns: ["consumed_by_event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      push_tokens: {
        Row: {
          created_at: string
          notify_developed: boolean
          notify_joins: boolean
          notify_reminder: boolean
          platform: string
          token: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          notify_developed?: boolean
          notify_joins?: boolean
          notify_reminder?: boolean
          platform: string
          token: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          notify_developed?: boolean
          notify_joins?: boolean
          notify_reminder?: boolean
          platform?: string
          token?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      creator_code_sales: {
        Row: {
          code: string | null
          commission_percent: number | null
          creator_name: string | null
          environment: string | null
          estimated_commission_cents: number | null
          event_created_at: string | null
          event_id: string | null
          event_name: string | null
          host_id: string | null
          kind: string | null
          list_cents: number | null
          product_id: string | null
          purchased_at: string | null
          store: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      creator_code_summary: {
        Row: {
          code: string | null
          creator_name: string | null
          estimated_commission_usd: number | null
          events_created: number | null
          hosts: number | null
          kind: string | null
          month: string | null
          sales: number | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      add_guestbook_entry: {
        Args: {
          p_entry_id: string
          p_event_id: string
          p_has_photo?: boolean
          p_note?: string
        }
        Returns: {
          created_at: string
          event_id: string
          has_photo: boolean
          height: number | null
          id: string
          note: string | null
          status: string
          user_id: string
          width: number | null
        }
        SetofOptions: {
          from: "*"
          to: "guestbook_entries"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      assign_mission_person: {
        Args: { p_person_id: string; p_user_id?: string }
        Returns: undefined
      }
      auto_assign_missions: { Args: { p_event_id: string }; Returns: number }
      base_product: { Args: { p_product_id: string }; Returns: string }
      can_edit_missions: { Args: { p_event_id: string }; Returns: boolean }
      check_creator_code: {
        Args: { p_code: string }
        Returns: {
          code: string
          discount_percent: number
        }[]
      }
      claim_join_notices: {
        Args: { p_limit?: number }
        Returns: {
          batched: boolean
          event_id: string
          event_name: string
          guest_name: string
          id: string
          joined: number
        }[]
      }
      claim_mission_person: {
        Args: { p_event_id: string; p_person_id: string }
        Returns: undefined
      }
      claim_notifications: {
        Args: { p_limit?: number }
        Returns: {
          event_id: string
          event_name: string
          id: string
          kind: Database["public"]["Enums"]["notification_kind"]
        }[]
      }
      claim_shot: {
        Args: { p_event_id: string; p_photo_id: string; p_taken_at?: string }
        Returns: {
          photo_id: string
          shots_left: number
          shots_taken: number
        }[]
      }
      complete_join_notice: {
        Args: { p_notice_id: string; p_recipients: number; p_skipped?: string }
        Returns: undefined
      }
      complete_notification: {
        Args: {
          p_notification_id: string
          p_recipients: number
          p_skipped?: string
        }
        Returns: undefined
      }
      create_event: {
        Args: {
          p_creator_code?: string
          p_ends_at: string
          p_event_type: Database["public"]["Enums"]["event_type"]
          p_look: Database["public"]["Enums"]["film_look"]
          p_max_members: number
          p_missions_per_guest?: number
          p_name: string
          p_roll_size: number
          p_transaction_id?: string
        }
        Returns: {
          cover: string | null
          created_at: string
          creator_code: string | null
          demo: string | null
          developed_at: string | null
          ends_at: string
          event_type: Database["public"]["Enums"]["event_type"]
          guestbook: boolean
          host_id: string
          id: string
          invite_code: string
          look: Database["public"]["Enums"]["film_look"]
          max_members: number
          missions_per_guest: number | null
          name: string
          photo_access: string
          reveal_delay_hours: number | null
          reveal_mode: string
          roll_size: number | null
          starts_at: string | null
          status: Database["public"]["Enums"]["event_status"]
        }
        SetofOptions: {
          from: "*"
          to: "events"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      deal_missions: { Args: { p_event_id: string }; Returns: undefined }
      deal_one_mission: {
        Args: { p_event_id: string; p_user_id: string }
        Returns: boolean
      }
      delete_guestbook_entry: {
        Args: { p_entry_id: string }
        Returns: undefined
      }
      demo_daily_limit: { Args: Record<PropertyKey, never>; Returns: number }
      demo_length: { Args: Record<PropertyKey, never>; Returns: string }
      demo_retention: { Args: Record<PropertyKey, never>; Returns: string }
      demo_template_id: { Args: Record<PropertyKey, never>; Returns: string }
      develop_expired_events: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      discount_product: {
        Args: { p_percent: number; p_product_id: string }
        Returns: string
      }
      dispatch_notifications: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      dispatch_purge: { Args: Record<PropertyKey, never>; Returns: boolean }
      edit_guestbook_entry: {
        Args: { p_entry_id: string; p_note: string }
        Returns: {
          created_at: string
          event_id: string
          has_photo: boolean
          height: number | null
          id: string
          note: string | null
          status: string
          user_id: string
          width: number | null
        }
        SetofOptions: {
          from: "*"
          to: "guestbook_entries"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      end_event: {
        Args: { p_event_id: string }
        Returns: {
          cover: string | null
          created_at: string
          creator_code: string | null
          demo: string | null
          developed_at: string | null
          ends_at: string
          event_type: Database["public"]["Enums"]["event_type"]
          guestbook: boolean
          host_id: string
          id: string
          invite_code: string
          look: Database["public"]["Enums"]["film_look"]
          max_members: number
          missions_per_guest: number | null
          name: string
          photo_access: string
          reveal_delay_hours: number | null
          reveal_mode: string
          roll_size: number | null
          starts_at: string | null
          status: Database["public"]["Enums"]["event_status"]
        }
        SetofOptions: {
          from: "*"
          to: "events"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      enqueue_ending_reminders: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      enqueue_reveal_notifications: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      event_gallery: {
        Args: { p_event_id: string }
        Returns: {
          blurhash: string
          height: number
          id: string
          status: Database["public"]["Enums"]["photo_status"]
          taken_at: string
          user_id: string
          width: number
        }[]
      }
      event_paid_level: { Args: { p_event_id: string }; Returns: number }
      event_plan_quote: {
        Args: { p_event_id: string; p_max_members: number; p_roll_size: number }
        Returns: {
          paid: boolean
          purchase_product: string
          required_level: number
          required_product: string
          unlocked_level: number
          unlocked_product: string
        }[]
      }
      event_storage_paths: {
        Args: { p_event_id: string }
        Returns: {
          path: string
        }[]
      }
      event_type_missions: {
        Args: { p_event_type: Database["public"]["Enums"]["event_type"] }
        Returns: string[]
      }
      event_unlocked_level: { Args: { p_event_id: string }; Returns: number }
      events_due_for_purge: {
        Args: { p_limit?: number }
        Returns: {
          event_id: string
        }[]
      }
      free_max_members: { Args: Record<PropertyKey, never>; Returns: number }
      general_missions: { Args: Record<PropertyKey, never>; Returns: string[] }
      generate_invite_code: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      generate_missions: { Args: { p_event_id: string }; Returns: number }
      group_level: { Args: { p_max_members: number }; Returns: number }
      guestbook_limit: { Args: Record<PropertyKey, never>; Returns: number }
      guestbook_note_max: { Args: Record<PropertyKey, never>; Returns: number }
      guestbook_path: {
        Args: { p_entry_id: string; p_event_id: string }
        Returns: string
      }
      invite_preview: {
        Args: { p_invite_code: string }
        Returns: {
          cover: string
          ends_at: string
          event_id: string
          host_name: string
          look: string
          name: string
          reveal_delay_hours: number
          reveal_mode: string
          roll_size: number
          starts_at: string
          status: string
        }[]
      }
      invoke_edge_function: { Args: { p_name: string }; Returns: boolean }
      is_event_developed: { Args: { p_event_id: string }; Returns: boolean }
      is_event_due_for_purge: { Args: { p_event_id: string }; Returns: boolean }
      is_event_host: {
        Args: { p_event_id: string; p_user_id: string }
        Returns: boolean
      }
      is_event_member: {
        Args: { p_event_id: string; p_user_id: string }
        Returns: boolean
      }
      is_event_revealed: { Args: { p_event_id: string }; Returns: boolean }
      join_event: {
        Args: { p_display_name: string; p_invite_code: string }
        Returns: string
      }
      join_notice_recipients: {
        Args: { p_notice_id: string }
        Returns: {
          token: string
        }[]
      }
      join_notice_window: { Args: Record<PropertyKey, never>; Returns: string }
      level_product: { Args: { p_level: number }; Returns: string }
      mark_guestbook_uploaded: {
        Args: { p_entry_id: string; p_height: number; p_width: number }
        Returns: {
          created_at: string
          event_id: string
          has_photo: boolean
          height: number | null
          id: string
          note: string | null
          status: string
          user_id: string
          width: number | null
        }
        SetofOptions: {
          from: "*"
          to: "guestbook_entries"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      mark_photo_uploaded: {
        Args: {
          p_blurhash?: string
          p_height: number
          p_photo_id: string
          p_width: number
        }
        Returns: undefined
      }
      max_event_days: { Args: Record<PropertyKey, never>; Returns: number }
      max_event_members: { Args: Record<PropertyKey, never>; Returns: number }
      max_event_missions: { Args: Record<PropertyKey, never>; Returns: number }
      max_mission_people: { Args: Record<PropertyKey, never>; Returns: number }
      mission_people_for_invite: {
        Args: { p_invite_code: string }
        Returns: {
          mine: boolean
          name: string
          person_id: string
        }[]
      }
      my_missions: {
        Args: { p_event_id: string }
        Returns: {
          body: string
          mission_id: string
          personal: boolean
          photo_id: string
        }[]
      }
      notification_recipients: {
        Args: { p_notification_id: string }
        Returns: {
          shots_left: number
          token: string
        }[]
      }
      open_event: {
        Args: { p_event_id: string }
        Returns: {
          cover: string | null
          created_at: string
          creator_code: string | null
          demo: string | null
          developed_at: string | null
          ends_at: string
          event_type: Database["public"]["Enums"]["event_type"]
          guestbook: boolean
          host_id: string
          id: string
          invite_code: string
          look: Database["public"]["Enums"]["film_look"]
          max_members: number
          missions_per_guest: number | null
          name: string
          photo_access: string
          reveal_delay_hours: number | null
          reveal_mode: string
          roll_size: number | null
          starts_at: string | null
          status: Database["public"]["Enums"]["event_status"]
        }
        SetofOptions: {
          from: "*"
          to: "events"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      orphaned_storage_paths: {
        Args: { p_limit?: number }
        Returns: {
          path: string
        }[]
      }
      plan_level: {
        Args: { p_max_members: number; p_roll_size: number }
        Returns: number
      }
      plan_product: {
        Args: { p_max_members: number; p_roll_size: number }
        Returns: string
      }
      prepare_account_deletion: {
        Args: { p_user_id: string }
        Returns: {
          hosted_event_ids: string[]
          photo_paths: string[]
        }[]
      }
      pricing: { Args: Record<PropertyKey, never>; Returns: Json }
      product_discount: { Args: { p_product_id: string }; Returns: number }
      product_level: { Args: { p_product_id: string }; Returns: number }
      product_list_cents: { Args: { p_product_id: string }; Returns: number }
      purge_event: { Args: { p_event_id: string }; Returns: boolean }
      register_push_token: {
        Args: {
          p_notify_developed?: boolean
          p_notify_joins?: boolean
          p_notify_reminder?: boolean
          p_platform: string
          p_token: string
        }
        Returns: undefined
      }
      reminder_lead: { Args: Record<PropertyKey, never>; Returns: string }
      reminder_min_event_length: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      report_guestbook_entry: {
        Args: { p_entry_id: string; p_reason?: string }
        Returns: undefined
      }
      report_photo: {
        Args: { p_photo_id: string; p_reason?: string }
        Returns: undefined
      }
      retention_period: { Args: Record<PropertyKey, never>; Returns: string }
      roll_level: { Args: Record<PropertyKey, never>; Returns: number }
      seed_missions: {
        Args: { p_event_id: string; p_per_guest: number }
        Returns: undefined
      }
      set_event_end: {
        Args: { p_ends_at: string; p_event_id: string }
        Returns: {
          cover: string | null
          created_at: string
          creator_code: string | null
          demo: string | null
          developed_at: string | null
          ends_at: string
          event_type: Database["public"]["Enums"]["event_type"]
          guestbook: boolean
          host_id: string
          id: string
          invite_code: string
          look: Database["public"]["Enums"]["film_look"]
          max_members: number
          missions_per_guest: number | null
          name: string
          photo_access: string
          reveal_delay_hours: number | null
          reveal_mode: string
          roll_size: number | null
          starts_at: string | null
          status: Database["public"]["Enums"]["event_status"]
        }
        SetofOptions: {
          from: "*"
          to: "events"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      set_event_guestbook: {
        Args: { p_event_id: string; p_on: boolean }
        Returns: {
          cover: string | null
          created_at: string
          creator_code: string | null
          demo: string | null
          developed_at: string | null
          ends_at: string
          event_type: Database["public"]["Enums"]["event_type"]
          guestbook: boolean
          host_id: string
          id: string
          invite_code: string
          look: Database["public"]["Enums"]["film_look"]
          max_members: number
          missions_per_guest: number | null
          name: string
          photo_access: string
          reveal_delay_hours: number | null
          reveal_mode: string
          roll_size: number | null
          starts_at: string | null
          status: Database["public"]["Enums"]["event_status"]
        }
        SetofOptions: {
          from: "*"
          to: "events"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      set_event_look: {
        Args: {
          p_event_id: string
          p_look: Database["public"]["Enums"]["film_look"]
        }
        Returns: {
          cover: string | null
          created_at: string
          creator_code: string | null
          demo: string | null
          developed_at: string | null
          ends_at: string
          event_type: Database["public"]["Enums"]["event_type"]
          guestbook: boolean
          host_id: string
          id: string
          invite_code: string
          look: Database["public"]["Enums"]["film_look"]
          max_members: number
          missions_per_guest: number | null
          name: string
          photo_access: string
          reveal_delay_hours: number | null
          reveal_mode: string
          roll_size: number | null
          starts_at: string | null
          status: Database["public"]["Enums"]["event_status"]
        }
        SetofOptions: {
          from: "*"
          to: "events"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      set_event_photo_access: {
        Args: { p_access: string; p_event_id: string }
        Returns: {
          cover: string | null
          created_at: string
          creator_code: string | null
          demo: string | null
          developed_at: string | null
          ends_at: string
          event_type: Database["public"]["Enums"]["event_type"]
          guestbook: boolean
          host_id: string
          id: string
          invite_code: string
          look: Database["public"]["Enums"]["film_look"]
          max_members: number
          missions_per_guest: number | null
          name: string
          photo_access: string
          reveal_delay_hours: number | null
          reveal_mode: string
          roll_size: number | null
          starts_at: string | null
          status: Database["public"]["Enums"]["event_status"]
        }
        SetofOptions: {
          from: "*"
          to: "events"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      set_event_plan: {
        Args: {
          p_event_id: string
          p_max_members: number
          p_roll_size: number
          p_transaction_id?: string
        }
        Returns: {
          cover: string | null
          created_at: string
          creator_code: string | null
          demo: string | null
          developed_at: string | null
          ends_at: string
          event_type: Database["public"]["Enums"]["event_type"]
          guestbook: boolean
          host_id: string
          id: string
          invite_code: string
          look: Database["public"]["Enums"]["film_look"]
          max_members: number
          missions_per_guest: number | null
          name: string
          photo_access: string
          reveal_delay_hours: number | null
          reveal_mode: string
          roll_size: number | null
          starts_at: string | null
          status: Database["public"]["Enums"]["event_status"]
        }
        SetofOptions: {
          from: "*"
          to: "events"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      set_event_reveal: {
        Args: { p_delay_hours?: number; p_event_id: string; p_mode: string }
        Returns: {
          cover: string | null
          created_at: string
          creator_code: string | null
          demo: string | null
          developed_at: string | null
          ends_at: string
          event_type: Database["public"]["Enums"]["event_type"]
          guestbook: boolean
          host_id: string
          id: string
          invite_code: string
          look: Database["public"]["Enums"]["film_look"]
          max_members: number
          missions_per_guest: number | null
          name: string
          photo_access: string
          reveal_delay_hours: number | null
          reveal_mode: string
          roll_size: number | null
          starts_at: string | null
          status: Database["public"]["Enums"]["event_status"]
        }
        SetofOptions: {
          from: "*"
          to: "events"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      set_event_start: {
        Args: { p_event_id: string; p_starts_at: string }
        Returns: {
          cover: string | null
          created_at: string
          creator_code: string | null
          demo: string | null
          developed_at: string | null
          ends_at: string
          event_type: Database["public"]["Enums"]["event_type"]
          guestbook: boolean
          host_id: string
          id: string
          invite_code: string
          look: Database["public"]["Enums"]["film_look"]
          max_members: number
          missions_per_guest: number | null
          name: string
          photo_access: string
          reveal_delay_hours: number | null
          reveal_mode: string
          roll_size: number | null
          starts_at: string | null
          status: Database["public"]["Enums"]["event_status"]
        }
        SetofOptions: {
          from: "*"
          to: "events"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      set_missions: {
        Args: { p_event_id: string; p_per_guest: number }
        Returns: {
          cover: string | null
          created_at: string
          creator_code: string | null
          demo: string | null
          developed_at: string | null
          ends_at: string
          event_type: Database["public"]["Enums"]["event_type"]
          guestbook: boolean
          host_id: string
          id: string
          invite_code: string
          look: Database["public"]["Enums"]["film_look"]
          max_members: number
          missions_per_guest: number | null
          name: string
          photo_access: string
          reveal_delay_hours: number | null
          reveal_mode: string
          roll_size: number | null
          starts_at: string | null
          status: Database["public"]["Enums"]["event_status"]
        }
        SetofOptions: {
          from: "*"
          to: "events"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      set_my_display_name: { Args: { p_name: string }; Returns: undefined }
      set_photo_mission: {
        Args: { p_mission_id?: string; p_photo_id: string }
        Returns: undefined
      }
      start_demo: {
        Args: { p_display_name?: string }
        Returns: {
          cover: string | null
          created_at: string
          creator_code: string | null
          demo: string | null
          developed_at: string | null
          ends_at: string
          event_type: Database["public"]["Enums"]["event_type"]
          guestbook: boolean
          host_id: string
          id: string
          invite_code: string
          look: Database["public"]["Enums"]["film_look"]
          max_members: number
          missions_per_guest: number | null
          name: string
          photo_access: string
          reveal_delay_hours: number | null
          reveal_mode: string
          roll_size: number | null
          starts_at: string | null
          status: Database["public"]["Enums"]["event_status"]
        }
        SetofOptions: {
          from: "*"
          to: "events"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      start_due_events: { Args: Record<PropertyKey, never>; Returns: number }
      start_event: {
        Args: { p_event_id: string }
        Returns: {
          cover: string | null
          created_at: string
          creator_code: string | null
          demo: string | null
          developed_at: string | null
          ends_at: string
          event_type: Database["public"]["Enums"]["event_type"]
          guestbook: boolean
          host_id: string
          id: string
          invite_code: string
          look: Database["public"]["Enums"]["film_look"]
          max_members: number
          missions_per_guest: number | null
          name: string
          photo_access: string
          reveal_delay_hours: number | null
          reveal_mode: string
          roll_size: number | null
          starts_at: string | null
          status: Database["public"]["Enums"]["event_status"]
        }
        SetofOptions: {
          from: "*"
          to: "events"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      unlimited_roll_cap: { Args: Record<PropertyKey, never>; Returns: number }
      unlock_max_members: { Args: { p_product_id: string }; Returns: number }
      unregister_push_token: { Args: { p_token: string }; Returns: undefined }
      upgrade_level_product: {
        Args: { p_from_level: number; p_to_level: number }
        Returns: string
      }
      upgrade_tier_steps: { Args: { p_product_id: string }; Returns: number }
    }
    Enums: {
      event_status: "setup" | "live" | "developed"
      event_type:
        | "wedding"
        | "birthday"
        | "trip"
        | "party"
        | "graduation"
        | "company"
        | "other"
      film_look: "golden" | "chrome" | "faded" | "mono" | "original"
      member_role: "host" | "guest"
      notification_kind: "developed" | "ending_soon"
      photo_status: "pending" | "uploaded" | "failed"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      event_status: ["setup", "live", "developed"],
      event_type: [
        "wedding",
        "birthday",
        "trip",
        "party",
        "graduation",
        "company",
        "other",
      ],
      film_look: ["golden", "chrome", "faded", "mono", "original"],
      member_role: ["host", "guest"],
      notification_kind: ["developed", "ending_soon"],
      photo_status: ["pending", "uploaded", "failed"],
    },
  },
} as const
