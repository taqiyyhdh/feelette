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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      entries: {
        Row: {
          content: NonNullable<Json>
          content_text: string
          created_at: string
          date_key: string
          entry_at: string
          id: string
          mood: Database["public"]["Enums"]["mood"]
          prompt_text: string | null
          search: unknown
          title: string | null
          updated_at: string
          user_id: string
          weather: string | null
          word_count: number
        }
        ComputedFields: never
        Insert: {
          content?: NonNullable<Json>
          content_text?: string
          created_at?: string
          date_key: string
          entry_at?: string
          id?: string
          mood: Database["public"]["Enums"]["mood"]
          prompt_text?: string | null
          search?: never
          title?: string | null
          updated_at?: string
          user_id?: string
          weather?: string | null
          word_count?: number
        }
        Update: {
          content?: NonNullable<Json>
          content_text?: string
          created_at?: string
          date_key?: string
          entry_at?: string
          id?: string
          mood?: Database["public"]["Enums"]["mood"]
          prompt_text?: string | null
          search?: never
          title?: string | null
          updated_at?: string
          user_id?: string
          weather?: string | null
          word_count?: number
        }
        Relationships: []
      }
      entry_tags: {
        Row: {
          entry_id: string
          tag_id: string
        }
        ComputedFields: never
        Insert: {
          entry_id: string
          tag_id: string
        }
        Update: {
          entry_id?: string
          tag_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "entry_tags_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: false
            referencedRelation: "entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entry_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "tags"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          auto_lock_minutes: number
          created_at: string
          display_name: string | null
          font_size: Database["public"]["Enums"]["font_size"]
          is_demo: boolean
          mood_theme: boolean
          prompt_enabled: boolean
          reminder_time: string | null
          theme_mode: Database["public"]["Enums"]["theme_mode"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auto_lock_minutes?: number
          created_at?: string
          display_name?: string | null
          font_size?: Database["public"]["Enums"]["font_size"]
          is_demo?: boolean
          mood_theme?: boolean
          prompt_enabled?: boolean
          reminder_time?: string | null
          theme_mode?: Database["public"]["Enums"]["theme_mode"]
          updated_at?: string
          user_id: string
        }
        Update: {
          auto_lock_minutes?: number
          created_at?: string
          display_name?: string | null
          font_size?: Database["public"]["Enums"]["font_size"]
          is_demo?: boolean
          mood_theme?: boolean
          prompt_enabled?: boolean
          reminder_time?: string | null
          theme_mode?: Database["public"]["Enums"]["theme_mode"]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      tags: {
        Row: {
          created_at: string
          id: string
          name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          user_id?: string
        }
        Relationships: []
      }
      user_pins: {
        Row: {
          failed_count: number
          locked_until: string | null
          pin_hash: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          failed_count?: number
          locked_until?: string | null
          pin_hash: string
          updated_at?: string
          user_id: string
        }
        Update: {
          failed_count?: number
          locked_until?: string | null
          pin_hash?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      calendar_month: {
        Args: { month: string }
        Returns: {
          date_key: string
          entry_id: string
          mood: Database["public"]["Enums"]["mood"]
        }[]
      }
      change_pin: {
        Args: { new_pin: string; old_pin: string }
        Returns: {
          ok: boolean
          retry_after: number
        }[]
      }
      cleanup_demo_users: { Args: Record<PropertyKey, never>; Returns: number }
      has_pin: { Args: Record<PropertyKey, never>; Returns: boolean }
      monthly_recap: {
        Args: { month: string }
        Returns: {
          date_keys: string[]
          mood_counts: Json
          top_tags: Json
          total: number
        }[]
      }
      reset_pin: { Args: Record<PropertyKey, never>; Returns: undefined }
      set_pin: { Args: { pin: string }; Returns: undefined }
      verify_pin: {
        Args: { pin: string }
        Returns: {
          ok: boolean
          retry_after: number
        }[]
      }
    }
    Enums: {
      font_size: "small" | "medium" | "large"
      mood:
        | "bahagia"
        | "senang"
        | "bersyukur"
        | "biasa"
        | "lelah"
        | "cemas"
        | "kesal"
        | "sedih"
        | "berat"
      theme_mode: "light" | "dark" | "system"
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
  public: {
    Enums: {
      font_size: ["small", "medium", "large"],
      mood: [
        "bahagia",
        "senang",
        "bersyukur",
        "biasa",
        "lelah",
        "cemas",
        "kesal",
        "sedih",
        "berat",
      ],
      theme_mode: ["light", "dark", "system"],
    },
  },
} as const
