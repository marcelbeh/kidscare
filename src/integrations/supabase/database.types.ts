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
  public: {
    Tables: {
      care_notes: {
        Row: {
          body: string
          child_id: string
          created_at: string
          deleted_at: string | null
          family_id: string
          id: string
          illness_id: string | null
          recorded_at: string
          title: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body: string
          child_id: string
          created_at?: string
          deleted_at?: string | null
          family_id: string
          id?: string
          illness_id?: string | null
          recorded_at?: string
          title?: string | null
          updated_at?: string
        }
        Update: {
          body?: string
          child_id?: string
          created_at?: string
          deleted_at?: string | null
          family_id?: string
          id?: string
          illness_id?: string | null
          recorded_at?: string
          title?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "care_notes_child_id_family_id_fkey"
            columns: ["child_id", "family_id"]
            isOneToOne: false
            referencedRelation: "children"
            referencedColumns: ["id", "family_id"]
          },
          {
            foreignKeyName: "care_notes_illness_id_child_id_family_id_fkey"
            columns: ["illness_id", "child_id", "family_id"]
            isOneToOne: false
            referencedRelation: "illness_episodes"
            referencedColumns: ["id", "child_id", "family_id"]
          },
        ]
      }
      children: {
        Row: {
          created_at: string
          created_by: string
          date_of_birth: string | null
          deleted_at: string | null
          family_id: string
          first_name: string
          id: string
          last_name: string | null
          notes: string | null
          avatar_key: string | null
          profile_image_path: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string
          date_of_birth?: string | null
          deleted_at?: string | null
          family_id: string
          first_name: string
          id?: string
          last_name?: string | null
          notes?: string | null
          avatar_key?: string | null
          profile_image_path?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          date_of_birth?: string | null
          deleted_at?: string | null
          family_id?: string
          first_name?: string
          id?: string
          last_name?: string | null
          notes?: string | null
          avatar_key?: string | null
          profile_image_path?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "children_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "families"
            referencedColumns: ["id"]
          },
        ]
      }
      families: {
        Row: {
          created_at: string
          created_by: string
          id: string
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      family_members: {
        Row: {
          created_at: string
          family_id: string
          id: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          family_id: string
          id?: string
          role?: string
          user_id: string
        }
        Update: {
          created_at?: string
          family_id?: string
          id?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "family_members_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "families"
            referencedColumns: ["id"]
          },
        ]
      }
      illness_episodes: {
        Row: {
          child_id: string
          created_at: string
          deleted_at: string | null
          ended_at: string | null
          family_id: string
          id: string
          notes: string | null
          started_at: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          child_id: string
          created_at?: string
          deleted_at?: string | null
          ended_at?: string | null
          family_id: string
          id?: string
          notes?: string | null
          started_at: string
          title: string
          updated_at?: string
        }
        Update: {
          child_id?: string
          created_at?: string
          deleted_at?: string | null
          ended_at?: string | null
          family_id?: string
          id?: string
          notes?: string | null
          started_at?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "illness_episodes_child_id_family_id_fkey"
            columns: ["child_id", "family_id"]
            isOneToOne: false
            referencedRelation: "children"
            referencedColumns: ["id", "family_id"]
          },
        ]
      }
      medication_administrations: {
        Row: {
          administered_at: string
          amount_unit: string | null
          child_id: string
          created_at: string
          deleted_at: string | null
          family_id: string
          id: string
          illness_id: string | null
          medication_id: string
          note: string | null
          recorded_amount: number | null
          source_note: string | null
          source_type: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          administered_at: string
          amount_unit?: string | null
          child_id: string
          created_at?: string
          deleted_at?: string | null
          family_id: string
          id?: string
          illness_id?: string | null
          medication_id: string
          note?: string | null
          recorded_amount?: number | null
          source_note?: string | null
          source_type?: string | null
          updated_at?: string
        }
        Update: {
          administered_at?: string
          amount_unit?: string | null
          child_id?: string
          created_at?: string
          deleted_at?: string | null
          family_id?: string
          id?: string
          illness_id?: string | null
          medication_id?: string
          note?: string | null
          recorded_amount?: number | null
          source_note?: string | null
          source_type?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "medication_administrations_child_id_family_id_fkey"
            columns: ["child_id", "family_id"]
            isOneToOne: false
            referencedRelation: "children"
            referencedColumns: ["id", "family_id"]
          },
          {
            foreignKeyName: "medication_administrations_illness_id_child_id_family_id_fkey"
            columns: ["illness_id", "child_id", "family_id"]
            isOneToOne: false
            referencedRelation: "illness_episodes"
            referencedColumns: ["id", "child_id", "family_id"]
          },
          {
            foreignKeyName: "medication_administrations_medication_id_child_id_family_i_fkey"
            columns: ["medication_id", "child_id", "family_id"]
            isOneToOne: false
            referencedRelation: "medications"
            referencedColumns: ["id", "child_id", "family_id"]
          },
        ]
      }
      medications: {
        Row: {
          active_ingredient: string | null
          child_id: string
          concentration: string | null
          created_at: string
          deleted_at: string | null
          family_id: string
          form: string | null
          id: string
          name: string
          note: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active_ingredient?: string | null
          child_id: string
          concentration?: string | null
          created_at?: string
          deleted_at?: string | null
          family_id: string
          form?: string | null
          id?: string
          name: string
          note?: string | null
          updated_at?: string
        }
        Update: {
          active_ingredient?: string | null
          child_id?: string
          concentration?: string | null
          created_at?: string
          deleted_at?: string | null
          family_id?: string
          form?: string | null
          id?: string
          name?: string
          note?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "medications_child_id_family_id_fkey"
            columns: ["child_id", "family_id"]
            isOneToOne: false
            referencedRelation: "children"
            referencedColumns: ["id", "family_id"]
          },
        ]
      }
      symptom_entries: {
        Row: {
          child_id: string
          created_at: string
          deleted_at: string | null
          family_id: string
          id: string
          illness_id: string | null
          note: string | null
          observed_at: string
          severity: string | null
          symptom: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          child_id: string
          created_at?: string
          deleted_at?: string | null
          family_id: string
          id?: string
          illness_id?: string | null
          note?: string | null
          observed_at: string
          severity?: string | null
          symptom: string
          updated_at?: string
        }
        Update: {
          child_id?: string
          created_at?: string
          deleted_at?: string | null
          family_id?: string
          id?: string
          illness_id?: string | null
          note?: string | null
          observed_at?: string
          severity?: string | null
          symptom?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "symptom_entries_child_id_family_id_fkey"
            columns: ["child_id", "family_id"]
            isOneToOne: false
            referencedRelation: "children"
            referencedColumns: ["id", "family_id"]
          },
          {
            foreignKeyName: "symptom_entries_illness_id_child_id_family_id_fkey"
            columns: ["illness_id", "child_id", "family_id"]
            isOneToOne: false
            referencedRelation: "illness_episodes"
            referencedColumns: ["id", "child_id", "family_id"]
          },
        ]
      }
      temperature_entries: {
        Row: {
          child_id: string
          created_at: string
          deleted_at: string | null
          family_id: string
          id: string
          illness_id: string | null
          measured_at: string
          method: string
          note: string | null
          updated_at: string
          value_celsius: number
        }
        ComputedFields: never
        Insert: {
          child_id: string
          created_at?: string
          deleted_at?: string | null
          family_id: string
          id?: string
          illness_id?: string | null
          measured_at: string
          method: string
          note?: string | null
          updated_at?: string
          value_celsius: number
        }
        Update: {
          child_id?: string
          created_at?: string
          deleted_at?: string | null
          family_id?: string
          id?: string
          illness_id?: string | null
          measured_at?: string
          method?: string
          note?: string | null
          updated_at?: string
          value_celsius?: number
        }
        Relationships: [
          {
            foreignKeyName: "temperature_entries_child_id_family_id_fkey"
            columns: ["child_id", "family_id"]
            isOneToOne: false
            referencedRelation: "children"
            referencedColumns: ["id", "family_id"]
          },
          {
            foreignKeyName: "temperature_entries_illness_id_child_id_family_id_fkey"
            columns: ["illness_id", "child_id", "family_id"]
            isOneToOne: false
            referencedRelation: "illness_episodes"
            referencedColumns: ["id", "child_id", "family_id"]
          },
        ]
      }
      weight_entries: {
        Row: {
          child_id: string
          created_at: string
          deleted_at: string | null
          family_id: string
          id: string
          measured_at: string
          note: string | null
          updated_at: string
          weight_kg: number
        }
        ComputedFields: never
        Insert: {
          child_id: string
          created_at?: string
          deleted_at?: string | null
          family_id: string
          id?: string
          measured_at: string
          note?: string | null
          updated_at?: string
          weight_kg: number
        }
        Update: {
          child_id?: string
          created_at?: string
          deleted_at?: string | null
          family_id?: string
          id?: string
          measured_at?: string
          note?: string | null
          updated_at?: string
          weight_kg?: number
        }
        Relationships: [
          {
            foreignKeyName: "weight_entries_child_id_family_id_fkey"
            columns: ["child_id", "family_id"]
            isOneToOne: false
            referencedRelation: "children"
            referencedColumns: ["id", "family_id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      create_family_with_owner: {
        Args: { family_name: string }
        Returns: string
      }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
