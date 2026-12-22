// Generado a partir de la base de datos. Tras cambiar las tablas, vuelve a generarlo:
// npx supabase gen types typescript --project-id <id del proyecto>

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: '17.2';
  };
  public: {
    Tables: {
      grupos: {
        Row: {
          codigo: string;
          creador_id: string | null;
          created_at: string;
          descripcion: string;
          id: string;
          max_participantes: number;
          nombre: string;
          tipo: string;
        };
        Insert: {
          codigo: string;
          creador_id?: string | null;
          created_at?: string;
          descripcion?: string;
          id?: string;
          max_participantes: number;
          nombre: string;
          tipo: string;
        };
        Update: {
          codigo?: string;
          creador_id?: string | null;
          created_at?: string;
          descripcion?: string;
          id?: string;
          max_participantes?: number;
          nombre?: string;
          tipo?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'grupos_creador_id_fkey';
            columns: ['creador_id'];
            isOneToOne: false;
            referencedRelation: 'usuarios';
            referencedColumns: ['id'];
          },
        ];
      };
      miembros_grupo: {
        Row: {
          fecha_union: string;
          grupo_id: string;
          rol: string;
          usuario_id: string;
        };
        Insert: {
          fecha_union?: string;
          grupo_id: string;
          rol?: string;
          usuario_id: string;
        };
        Update: {
          fecha_union?: string;
          grupo_id?: string;
          rol?: string;
          usuario_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'miembros_grupo_grupo_id_fkey';
            columns: ['grupo_id'];
            isOneToOne: false;
            referencedRelation: 'grupos';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'miembros_grupo_usuario_id_fkey';
            columns: ['usuario_id'];
            isOneToOne: false;
            referencedRelation: 'usuarios';
            referencedColumns: ['id'];
          },
        ];
      };
      usuarios: {
        Row: { created_at: string; id: string; nick: string };
        Insert: { created_at?: string; id: string; nick: string };
        Update: { created_at?: string; id?: string; nick?: string };
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      crear_grupo: {
        Args: {
          p_descripcion: string;
          p_max_participantes: number;
          p_nombre: string;
          p_tipo: string;
        };
        Returns: string;
      };
      grupos_publicos: {
        Args: Record<PropertyKey, never>;
        Returns: {
          descripcion: string;
          id: string;
          max_participantes: number;
          nombre: string;
          num_miembros: number;
        }[];
      };
      nick_disponible: { Args: { p_nick: string }; Returns: boolean };
      unirse_a_grupo_publico: { Args: { p_grupo_id: string }; Returns: string };
      unirse_con_codigo: { Args: { p_codigo: string }; Returns: string };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
