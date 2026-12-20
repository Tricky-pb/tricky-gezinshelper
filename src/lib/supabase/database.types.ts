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
    PostgrestVersion: "17.1"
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
      activiteiten: {
        Row: {
          created_at: string
          datum: string
          gewist: boolean
          gezin_id: string
          id: string
          klaar: boolean
          titel: string
          tot: string | null
          van: string | null
          wie: string[]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          datum: string
          gewist?: boolean
          gezin_id: string
          id?: string
          klaar?: boolean
          titel: string
          tot?: string | null
          van?: string | null
          wie?: string[]
        }
        Update: {
          created_at?: string
          datum?: string
          gewist?: boolean
          gezin_id?: string
          id?: string
          klaar?: boolean
          titel?: string
          tot?: string | null
          van?: string | null
          wie?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "activiteiten_gezin_id_fkey"
            columns: ["gezin_id"]
            isOneToOne: false
            referencedRelation: "gezinnen"
            referencedColumns: ["id"]
          },
        ]
      }
      beloningen: {
        Row: {
          created_at: string
          emoji: string
          gezin_id: string
          id: string
          naam: string
          volgorde: number
          weken: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          emoji?: string
          gezin_id: string
          id?: string
          naam: string
          volgorde?: number
          weken: number
        }
        Update: {
          created_at?: string
          emoji?: string
          gezin_id?: string
          id?: string
          naam?: string
          volgorde?: number
          weken?: number
        }
        Relationships: [
          {
            foreignKeyName: "beloningen_gezin_id_fkey"
            columns: ["gezin_id"]
            isOneToOne: false
            referencedRelation: "gezinnen"
            referencedColumns: ["id"]
          },
        ]
      }
      gerecht_aanpassingen: {
        Row: {
          bereidingstijd_min: number | null
          bron: string | null
          created_at: string
          emoji: string
          gerecht_id: string
          gezin_id: string
          glutenvrij: boolean
          glutenvrij_alternatief: string | null
          ingredienten: string[]
          naam: string
          soort: string
          stappen: string[]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bereidingstijd_min?: number | null
          bron?: string | null
          created_at?: string
          emoji: string
          gerecht_id: string
          gezin_id: string
          glutenvrij: boolean
          glutenvrij_alternatief?: string | null
          ingredienten: string[]
          naam: string
          soort: string
          stappen: string[]
          updated_at?: string
        }
        Update: {
          bereidingstijd_min?: number | null
          bron?: string | null
          created_at?: string
          emoji?: string
          gerecht_id?: string
          gezin_id?: string
          glutenvrij?: boolean
          glutenvrij_alternatief?: string | null
          ingredienten?: string[]
          naam?: string
          soort?: string
          stappen?: string[]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "gerecht_aanpassingen_gerecht_id_fkey"
            columns: ["gerecht_id"]
            isOneToOne: false
            referencedRelation: "gerechten"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gerecht_aanpassingen_gezin_id_fkey"
            columns: ["gezin_id"]
            isOneToOne: false
            referencedRelation: "gezinnen"
            referencedColumns: ["id"]
          },
        ]
      }
      gerecht_voorkeuren: {
        Row: {
          created_at: string
          favoriet: boolean
          foto_path: string | null
          frequentie: string
          gerecht_id: string
          gezin_id: string
          updated_at: string
          verborgen: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          favoriet?: boolean
          foto_path?: string | null
          frequentie?: string
          gerecht_id: string
          gezin_id: string
          updated_at?: string
          verborgen?: boolean
        }
        Update: {
          created_at?: string
          favoriet?: boolean
          foto_path?: string | null
          frequentie?: string
          gerecht_id?: string
          gezin_id?: string
          updated_at?: string
          verborgen?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "gerecht_voorkeuren_gerecht_id_fkey"
            columns: ["gerecht_id"]
            isOneToOne: false
            referencedRelation: "gerechten"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gerecht_voorkeuren_gezin_id_fkey"
            columns: ["gezin_id"]
            isOneToOne: false
            referencedRelation: "gezinnen"
            referencedColumns: ["id"]
          },
        ]
      }
      gerechten: {
        Row: {
          bereidingstijd_min: number | null
          bron: string | null
          created_at: string
          emoji: string
          foto_path: string | null
          gezin_id: string | null
          glutenvrij: boolean
          glutenvrij_alternatief: string | null
          id: string
          ingredienten: string[]
          naam: string
          soort: string
          stappen: string[]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bereidingstijd_min?: number | null
          bron?: string | null
          created_at?: string
          emoji?: string
          foto_path?: string | null
          gezin_id?: string | null
          glutenvrij?: boolean
          glutenvrij_alternatief?: string | null
          id?: string
          ingredienten?: string[]
          naam: string
          soort: string
          stappen?: string[]
          updated_at?: string
        }
        Update: {
          bereidingstijd_min?: number | null
          bron?: string | null
          created_at?: string
          emoji?: string
          foto_path?: string | null
          gezin_id?: string | null
          glutenvrij?: boolean
          glutenvrij_alternatief?: string | null
          id?: string
          ingredienten?: string[]
          naam?: string
          soort?: string
          stappen?: string[]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "gerechten_gezin_id_fkey"
            columns: ["gezin_id"]
            isOneToOne: false
            referencedRelation: "gezinnen"
            referencedColumns: ["id"]
          },
        ]
      }
      gezinnen: {
        Row: {
          created_at: string
          glutenvrij: boolean
          id: string
          menu_aantallen: NonNullable<Json>
          naam: string
          uitnodigingscode: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          glutenvrij?: boolean
          id?: string
          menu_aantallen?: NonNullable<Json>
          naam: string
          uitnodigingscode: string
        }
        Update: {
          created_at?: string
          glutenvrij?: boolean
          id?: string
          menu_aantallen?: NonNullable<Json>
          naam?: string
          uitnodigingscode?: string
        }
        Relationships: []
      }
      gezinsleden: {
        Row: {
          created_at: string
          gezin_id: string
          id: string
          kleur: number
          naam: string
          rol: string
          sport_doel: number
          user_id: string | null
          volgorde: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          gezin_id: string
          id?: string
          kleur?: number
          naam: string
          rol?: string
          sport_doel?: number
          user_id?: string | null
          volgorde?: number
        }
        Update: {
          created_at?: string
          gezin_id?: string
          id?: string
          kleur?: number
          naam?: string
          rol?: string
          sport_doel?: number
          user_id?: string | null
          volgorde?: number
        }
        Relationships: [
          {
            foreignKeyName: "gezinsleden_gezin_id_fkey"
            columns: ["gezin_id"]
            isOneToOne: false
            referencedRelation: "gezinnen"
            referencedColumns: ["id"]
          },
        ]
      }
      sport_logs: {
        Row: {
          created_at: string
          datum: string
          gewist: boolean
          gezin_id: string
          gezinslid_id: string
          id: string
          sport_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          datum: string
          gewist?: boolean
          gezin_id: string
          gezinslid_id: string
          id?: string
          sport_id?: string | null
        }
        Update: {
          created_at?: string
          datum?: string
          gewist?: boolean
          gezin_id?: string
          gezinslid_id?: string
          id?: string
          sport_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sport_logs_gezin_id_fkey"
            columns: ["gezin_id"]
            isOneToOne: false
            referencedRelation: "gezinnen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sport_logs_gezinslid_id_fkey"
            columns: ["gezinslid_id"]
            isOneToOne: false
            referencedRelation: "gezinsleden"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sport_logs_sport_id_fkey"
            columns: ["sport_id"]
            isOneToOne: false
            referencedRelation: "sporten"
            referencedColumns: ["id"]
          },
        ]
      }
      sport_planning: {
        Row: {
          created_at: string
          datum: string
          gewist: boolean
          gezin_id: string
          gezinslid_id: string
          id: string
          sport_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          datum: string
          gewist?: boolean
          gezin_id: string
          gezinslid_id: string
          id?: string
          sport_id: string
        }
        Update: {
          created_at?: string
          datum?: string
          gewist?: boolean
          gezin_id?: string
          gezinslid_id?: string
          id?: string
          sport_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sport_planning_gezin_id_fkey"
            columns: ["gezin_id"]
            isOneToOne: false
            referencedRelation: "gezinnen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sport_planning_gezinslid_id_fkey"
            columns: ["gezinslid_id"]
            isOneToOne: false
            referencedRelation: "gezinsleden"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sport_planning_sport_id_fkey"
            columns: ["sport_id"]
            isOneToOne: false
            referencedRelation: "sporten"
            referencedColumns: ["id"]
          },
        ]
      }
      sporten: {
        Row: {
          created_at: string
          gewist: boolean
          gezin_id: string
          id: string
          naam: string
          volgorde: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          gewist?: boolean
          gezin_id: string
          id?: string
          naam: string
          volgorde?: number
        }
        Update: {
          created_at?: string
          gewist?: boolean
          gezin_id?: string
          id?: string
          naam?: string
          volgorde?: number
        }
        Relationships: [
          {
            foreignKeyName: "sporten_gezin_id_fkey"
            columns: ["gezin_id"]
            isOneToOne: false
            referencedRelation: "gezinnen"
            referencedColumns: ["id"]
          },
        ]
      }
      streaks: {
        Row: {
          beloning_id: string | null
          bericht: string | null
          beste: number
          gemist: number
          gewonnen_id: string | null
          gezin_id: string
          goed: number
          laatste_week: string
          max_gemist: number
          reeks: boolean[]
          startweek: string | null
        }
        ComputedFields: never
        Insert: {
          beloning_id?: string | null
          bericht?: string | null
          beste?: number
          gemist?: number
          gewonnen_id?: string | null
          gezin_id: string
          goed?: number
          laatste_week: string
          max_gemist?: number
          reeks?: boolean[]
          startweek?: string | null
        }
        Update: {
          beloning_id?: string | null
          bericht?: string | null
          beste?: number
          gemist?: number
          gewonnen_id?: string | null
          gezin_id?: string
          goed?: number
          laatste_week?: string
          max_gemist?: number
          reeks?: boolean[]
          startweek?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "streaks_beloning_id_fkey"
            columns: ["beloning_id"]
            isOneToOne: false
            referencedRelation: "beloningen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "streaks_gewonnen_id_fkey"
            columns: ["gewonnen_id"]
            isOneToOne: false
            referencedRelation: "beloningen"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "streaks_gezin_id_fkey"
            columns: ["gezin_id"]
            isOneToOne: true
            referencedRelation: "gezinnen"
            referencedColumns: ["id"]
          },
        ]
      }
      taak_sjablonen: {
        Row: {
          created_at: string
          gezin_id: string
          id: string
          titel: string
          volgorde: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          gezin_id: string
          id?: string
          titel: string
          volgorde?: number
        }
        Update: {
          created_at?: string
          gezin_id?: string
          id?: string
          titel?: string
          volgorde?: number
        }
        Relationships: [
          {
            foreignKeyName: "taak_sjablonen_gezin_id_fkey"
            columns: ["gezin_id"]
            isOneToOne: false
            referencedRelation: "gezinnen"
            referencedColumns: ["id"]
          },
        ]
      }
      taken: {
        Row: {
          created_at: string
          dag: number
          gewist: boolean
          gezin_id: string
          herhalend: boolean
          id: string
          klaar_week: string | null
          titel: string
          week_start: string | null
          wie: string[]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dag: number
          gewist?: boolean
          gezin_id: string
          herhalend?: boolean
          id?: string
          klaar_week?: string | null
          titel: string
          week_start?: string | null
          wie?: string[]
        }
        Update: {
          created_at?: string
          dag?: number
          gewist?: boolean
          gezin_id?: string
          herhalend?: boolean
          id?: string
          klaar_week?: string | null
          titel?: string
          week_start?: string | null
          wie?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "taken_gezin_id_fkey"
            columns: ["gezin_id"]
            isOneToOne: false
            referencedRelation: "gezinnen"
            referencedColumns: ["id"]
          },
        ]
      }
      weekmenu: {
        Row: {
          created_at: string
          datum: string
          gerecht_id: string | null
          gezin_id: string
          glutenvrij_aangepast: boolean
          id: string
          op_winkellijst: boolean
          soort: string
          updated_at: string
          vast: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          datum: string
          gerecht_id?: string | null
          gezin_id: string
          glutenvrij_aangepast?: boolean
          id?: string
          op_winkellijst?: boolean
          soort: string
          updated_at?: string
          vast?: boolean
        }
        Update: {
          created_at?: string
          datum?: string
          gerecht_id?: string | null
          gezin_id?: string
          glutenvrij_aangepast?: boolean
          id?: string
          op_winkellijst?: boolean
          soort?: string
          updated_at?: string
          vast?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "weekmenu_gerecht_id_fkey"
            columns: ["gerecht_id"]
            isOneToOne: false
            referencedRelation: "gerechten"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "weekmenu_gezin_id_fkey"
            columns: ["gezin_id"]
            isOneToOne: false
            referencedRelation: "gezinnen"
            referencedColumns: ["id"]
          },
        ]
      }
      winkellijst_items: {
        Row: {
          created_at: string
          datum: string | null
          gewist: boolean
          gezin_id: string
          id: string
          in_huis: boolean
          sleutel: string | null
          tekst: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          datum?: string | null
          gewist?: boolean
          gezin_id: string
          id?: string
          in_huis?: boolean
          sleutel?: string | null
          tekst: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          datum?: string | null
          gewist?: boolean
          gezin_id?: string
          id?: string
          in_huis?: boolean
          sleutel?: string | null
          tekst?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "winkellijst_items_gezin_id_fkey"
            columns: ["gezin_id"]
            isOneToOne: false
            referencedRelation: "gezinnen"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      beloning_kiezen: {
        Args: { beloning: string; gezin: string }
        Returns: undefined
      }
      beloning_kiezen_op: {
        Args: { beloning: string; gezin: string; vandaag: string }
        Returns: undefined
      }
      gezin_code_vernieuwen: { Args: { gezin: string }; Returns: string }
      gezin_info: { Args: { code: string }; Returns: Json }
      gezin_joinen: {
        Args: { code: string; gezinslid_id?: string }
        Returns: string
      }
      gezin_maken: { Args: { leden: Json; naam: string }; Returns: string }
      gezin_standaard_sport: { Args: { g: string }; Returns: undefined }
      gezin_standaarden: { Args: { g: string }; Returns: undefined }
      is_beheerder: { Args: { g: string }; Returns: boolean }
      is_eigen_gezinsmap: { Args: { pad: string }; Returns: boolean }
      is_gezinslid: { Args: { g: string }; Returns: boolean }
      nieuwe_uitnodigingscode: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      sport_loggen: {
        Args: {
          dag: string
          gedaan: boolean
          gezin: string
          gezinslid: string
          sport: string
        }
        Returns: undefined
      }
      sport_plannen: {
        Args: {
          dag: string
          gepland: boolean
          gezin: string
          gezinsleden: string[]
          sport: string
        }
        Returns: undefined
      }
      streak_afsluiten: { Args: { gezin: string }; Returns: undefined }
      streak_afsluiten_op: {
        Args: { gezin: string; vandaag: string }
        Returns: undefined
      }
      streak_week_gehaald: {
        Args: { gezin: string; week: string }
        Returns: boolean
      }
      weekmenu_opslaan: {
        Args: { dagen: Json; gezin: string; vervang: boolean }
        Returns: undefined
      }
      weekmenu_verwisselen: {
        Args: { dag_a: string; dag_b: string; gezin: string }
        Returns: undefined
      }
      winkellijst_vinken: {
        Args: { gezin: string; in_huis: boolean; items: Json }
        Returns: undefined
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const
