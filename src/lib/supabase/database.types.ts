// VOORLOPIG met de hand geschreven; wordt vervangen door `pnpm gen-types`
// zodra de migratie online staat.
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      gezinnen: {
        Row: { created_at: string; glutenvrij: boolean; id: string; menu_aantallen: Json; naam: string; uitnodigingscode: string };
        Insert: { created_at?: string; glutenvrij?: boolean; id?: string; menu_aantallen?: Json; naam: string; uitnodigingscode: string };
        Update: { created_at?: string; glutenvrij?: boolean; id?: string; menu_aantallen?: Json; naam?: string; uitnodigingscode?: string };
        Relationships: [];
      };
      gezinsleden: {
        Row: { created_at: string; gezin_id: string; id: string; kleur: number; naam: string; rol: string; sport_doel: number; user_id: string | null; volgorde: number };
        Insert: { created_at?: string; gezin_id: string; id?: string; kleur?: number; naam: string; rol?: string; sport_doel?: number; user_id?: string | null; volgorde?: number };
        Update: { created_at?: string; gezin_id?: string; id?: string; kleur?: number; naam?: string; rol?: string; sport_doel?: number; user_id?: string | null; volgorde?: number };
        Relationships: [
          { foreignKeyName: "gezinsleden_gezin_id_fkey"; columns: ["gezin_id"]; isOneToOne: false; referencedRelation: "gezinnen"; referencedColumns: ["id"] },
        ];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      gezin_code_vernieuwen: { Args: { gezin: string }; Returns: string };
      gezin_info: { Args: { code: string }; Returns: Json };
      gezin_joinen: { Args: { code: string; gezinslid_id?: string }; Returns: string };
      gezin_maken: { Args: { leden: Json; naam: string }; Returns: string };
      is_beheerder: { Args: { g: string }; Returns: boolean };
      is_gezinslid: { Args: { g: string }; Returns: boolean };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
