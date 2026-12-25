// Generado a partir de la base de datos. Tras cambiar las tablas, vuelve a generarlo:
// npx supabase gen types typescript --project-id <id del proyecto>

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: '17.2';
  };
  public: {
    Tables: {
      ajustes_notificaciones: {
        Row: { chat: boolean; recordatorios: boolean; resultados: boolean; usuario_id: string };
        Insert: {
          chat?: boolean;
          recordatorios?: boolean;
          resultados?: boolean;
          usuario_id: string;
        };
        Update: {
          chat?: boolean;
          recordatorios?: boolean;
          resultados?: boolean;
          usuario_id?: string;
        };
        Relationships: [];
      };
      avisos: {
        Row: {
          clave: string;
          created_at: string;
          grupo_id: string | null;
          id: number;
          jornada: number | null;
          leido: boolean;
          mensaje: string;
          tipo: string;
          usuario_id: string;
        };
        Insert: {
          clave: string;
          created_at?: string;
          grupo_id?: string | null;
          id?: number;
          jornada?: number | null;
          leido?: boolean;
          mensaje: string;
          tipo: string;
          usuario_id: string;
        };
        Update: {
          clave?: string;
          created_at?: string;
          grupo_id?: string | null;
          id?: number;
          jornada?: number | null;
          leido?: boolean;
          mensaje?: string;
          tipo?: string;
          usuario_id?: string;
        };
        Relationships: [];
      };
      equipos: {
        Row: {
          id: number;
          nombre: string;
          nombre_corto: string;
        };
        Insert: {
          id: number;
          nombre: string;
          nombre_corto: string;
        };
        Update: {
          id?: number;
          nombre?: string;
          nombre_corto?: string;
        };
        Relationships: [];
      };
      bloqueos: {
        Row: { bloqueado_id: string; bloqueador_id: string; created_at: string; nick: string };
        Insert: { bloqueado_id: string; bloqueador_id: string; created_at?: string; nick: string };
        Update: {
          bloqueado_id?: string;
          bloqueador_id?: string;
          created_at?: string;
          nick?: string;
        };
        Relationships: [];
      };
      moderadores: {
        Row: { usuario_id: string };
        Insert: { usuario_id: string };
        Update: { usuario_id?: string };
        Relationships: [];
      };
      expulsados: {
        Row: { created_at: string; grupo_id: string; nick: string; usuario_id: string };
        Insert: { created_at?: string; grupo_id: string; nick: string; usuario_id: string };
        Update: { created_at?: string; grupo_id?: string; nick?: string; usuario_id?: string };
        Relationships: [];
      };
      grupo_ediciones: {
        Row: {
          vidas: number;
          created_at: string;
          estado: string;
          grupo_id: string;
          id: string;
          jornada_inicio_id: number;
          permite_empate: boolean;
          temporada_id: number;
        };
        Insert: {
          vidas?: number;
          created_at?: string;
          estado?: string;
          grupo_id: string;
          id?: string;
          jornada_inicio_id: number;
          permite_empate: boolean;
          temporada_id: number;
        };
        Update: {
          vidas?: number;
          created_at?: string;
          estado?: string;
          grupo_id?: string;
          id?: string;
          jornada_inicio_id?: number;
          permite_empate?: boolean;
          temporada_id?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'grupo_ediciones_grupo_id_fkey';
            columns: ['grupo_id'];
            isOneToOne: false;
            referencedRelation: 'grupos';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'grupo_ediciones_jornada_inicio_id_fkey';
            columns: ['jornada_inicio_id'];
            isOneToOne: false;
            referencedRelation: 'jornadas';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'grupo_ediciones_temporada_id_fkey';
            columns: ['temporada_id'];
            isOneToOne: false;
            referencedRelation: 'temporadas';
            referencedColumns: ['id'];
          },
        ];
      };
      grupos: {
        Row: {
          liga: string;
          vidas: number;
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
          liga?: string;
          vidas?: number;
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
          liga?: string;
          vidas?: number;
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
            foreignKeyName: 'grupos_liga_fkey';
            columns: ['liga'];
            isOneToOne: false;
            referencedRelation: 'ligas';
            referencedColumns: ['codigo'];
          },
          {
            foreignKeyName: 'grupos_creador_id_fkey';
            columns: ['creador_id'];
            isOneToOne: false;
            referencedRelation: 'usuarios';
            referencedColumns: ['id'];
          },
        ];
      };
      jornadas: {
        Row: {
          id: number;
          limite: string | null;
          numero: number;
          temporada_id: number;
        };
        Insert: {
          id?: never;
          limite?: string | null;
          numero: number;
          temporada_id: number;
        };
        Update: {
          id?: never;
          limite?: string | null;
          numero?: number;
          temporada_id?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'jornadas_temporada_id_fkey';
            columns: ['temporada_id'];
            isOneToOne: false;
            referencedRelation: 'temporadas';
            referencedColumns: ['id'];
          },
        ];
      };
      ligas: {
        Row: {
          activa: boolean;
          codigo: string;
          nombre: string;
        };
        Insert: {
          activa?: boolean;
          codigo: string;
          nombre: string;
        };
        Update: {
          activa?: boolean;
          codigo?: string;
          nombre?: string;
        };
        Relationships: [];
      };
      mensajes: {
        Row: {
          created_at: string;
          grupo_id: string;
          id: number;
          responde_a: number | null;
          texto: string;
          usuario_id: string;
        };
        Insert: {
          created_at?: string;
          grupo_id: string;
          id?: never;
          responde_a?: number | null;
          texto: string;
          usuario_id: string;
        };
        Update: {
          created_at?: string;
          grupo_id?: string;
          id?: never;
          responde_a?: number | null;
          texto?: string;
          usuario_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'mensajes_grupo_id_fkey';
            columns: ['grupo_id'];
            isOneToOne: false;
            referencedRelation: 'grupos';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'mensajes_responde_a_fkey';
            columns: ['responde_a'];
            isOneToOne: false;
            referencedRelation: 'mensajes';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'mensajes_usuario_id_fkey';
            columns: ['usuario_id'];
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
          orden: number | null;
          rol: string;
          usuario_id: string;
        };
        Insert: {
          fecha_union?: string;
          grupo_id: string;
          orden?: number | null;
          rol?: string;
          usuario_id: string;
        };
        Update: {
          fecha_union?: string;
          grupo_id?: string;
          orden?: number | null;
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
      participantes: {
        Row: {
          perdonadas: number[];
          vuelta_id: number | null;
          edicion_id: string;
          eliminado_en: number | null;
          estado: string;
          id: string;
          usuario_id: string;
        };
        Insert: {
          perdonadas?: number[];
          vuelta_id?: number | null;
          edicion_id: string;
          eliminado_en?: number | null;
          estado?: string;
          id?: string;
          usuario_id: string;
        };
        Update: {
          perdonadas?: number[];
          vuelta_id?: number | null;
          edicion_id?: string;
          eliminado_en?: number | null;
          estado?: string;
          id?: string;
          usuario_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'participantes_vuelta_id_fkey';
            columns: ['vuelta_id'];
            isOneToOne: false;
            referencedRelation: 'jornadas';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'participantes_edicion_id_fkey';
            columns: ['edicion_id'];
            isOneToOne: false;
            referencedRelation: 'grupo_ediciones';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'participantes_usuario_id_fkey';
            columns: ['usuario_id'];
            isOneToOne: false;
            referencedRelation: 'usuarios';
            referencedColumns: ['id'];
          },
        ];
      };
      partidos: {
        Row: {
          estado: string;
          fecha: string;
          goles_local: number | null;
          goles_visitante: number | null;
          hora_confirmada: boolean;
          id: number;
          jornada_id: number;
          local_id: number;
          visitante_id: number;
        };
        Insert: {
          estado: string;
          fecha: string;
          goles_local?: number | null;
          goles_visitante?: number | null;
          hora_confirmada: boolean;
          id: number;
          jornada_id: number;
          local_id: number;
          visitante_id: number;
        };
        Update: {
          estado?: string;
          fecha?: string;
          goles_local?: number | null;
          goles_visitante?: number | null;
          hora_confirmada?: boolean;
          id?: number;
          jornada_id?: number;
          local_id?: number;
          visitante_id?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'partidos_jornada_id_fkey';
            columns: ['jornada_id'];
            isOneToOne: false;
            referencedRelation: 'jornadas';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'partidos_local_id_fkey';
            columns: ['local_id'];
            isOneToOne: false;
            referencedRelation: 'equipos';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'partidos_visitante_id_fkey';
            columns: ['visitante_id'];
            isOneToOne: false;
            referencedRelation: 'equipos';
            referencedColumns: ['id'];
          },
        ];
      };
      posiciones: {
        Row: {
          equipo_id: number;
          posicion: number;
          puntos: number;
          temporada_id: number;
        };
        Insert: {
          equipo_id: number;
          posicion: number;
          puntos: number;
          temporada_id: number;
        };
        Update: {
          equipo_id?: number;
          posicion?: number;
          puntos?: number;
          temporada_id?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'posiciones_equipo_id_fkey';
            columns: ['equipo_id'];
            isOneToOne: false;
            referencedRelation: 'equipos';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'posiciones_temporada_id_fkey';
            columns: ['temporada_id'];
            isOneToOne: false;
            referencedRelation: 'temporadas';
            referencedColumns: ['id'];
          },
        ];
      };
      selecciones: {
        Row: {
          equipo_id: number;
          fecha_eleccion: string;
          jornada_id: number;
          participante_id: string;
          resultado: string;
        };
        Insert: {
          equipo_id: number;
          fecha_eleccion?: string;
          jornada_id: number;
          participante_id: string;
          resultado?: string;
        };
        Update: {
          equipo_id?: number;
          fecha_eleccion?: string;
          jornada_id?: number;
          participante_id?: string;
          resultado?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'selecciones_equipo_id_fkey';
            columns: ['equipo_id'];
            isOneToOne: false;
            referencedRelation: 'equipos';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'selecciones_jornada_id_fkey';
            columns: ['jornada_id'];
            isOneToOne: false;
            referencedRelation: 'jornadas';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'selecciones_participante_id_fkey';
            columns: ['participante_id'];
            isOneToOne: false;
            referencedRelation: 'participantes';
            referencedColumns: ['id'];
          },
        ];
      };
      reacciones: {
        Row: {
          created_at: string;
          emoji: string;
          grupo_id: string;
          id: number;
          mensaje_id: number;
          usuario_id: string;
        };
        Insert: never;
        Update: never;
        Relationships: [
          {
            foreignKeyName: 'reacciones_mensaje_fkey';
            columns: ['grupo_id', 'mensaje_id'];
            isOneToOne: false;
            referencedRelation: 'mensajes';
            referencedColumns: ['grupo_id', 'id'];
          },
          {
            foreignKeyName: 'reacciones_usuario_id_fkey';
            columns: ['usuario_id'];
            isOneToOne: false;
            referencedRelation: 'usuarios';
            referencedColumns: ['id'];
          },
        ];
      };
      temporadas: {
        Row: {
          fecha_fin: string;
          fecha_inicio: string;
          id: number;
          liga: string;
        };
        Insert: {
          fecha_fin: string;
          fecha_inicio: string;
          id: number;
          liga: string;
        };
        Update: {
          fecha_fin?: string;
          fecha_inicio?: string;
          id?: number;
          liga?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'temporadas_liga_fkey';
            columns: ['liga'];
            isOneToOne: false;
            referencedRelation: 'ligas';
            referencedColumns: ['codigo'];
          },
        ];
      };
      usuarios: {
        Row: { created_at: string; id: string; nick: string; normas_aceptadas_en: string | null };
        Insert: {
          created_at?: string;
          id: string;
          nick: string;
          normas_aceptadas_en?: string | null;
        };
        Update: {
          created_at?: string;
          id?: string;
          nick?: string;
          normas_aceptadas_en?: string | null;
        };
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      guardar_suscripcion: {
        Args: { p_auth: string; p_endpoint: string; p_p256dh: string };
        Returns: undefined;
      };
      probar_notificacion: { Args: { p_endpoint: string }; Returns: undefined };
      mis_juegos: {
        Args: never;
        Returns: {
          elegidos: number;
          equipo: string | null;
          equipo_id: number | null;
          estado: string | null;
          grupo_id: string;
          jornada: number | null;
          limite: string | null;
          vivos: number;
          vuelta: string | null;
        }[];
      };
      quien_ha_elegido: { Args: { p_edicion_id: string }; Returns: string[] };
      quitar_suscripcion: { Args: { p_endpoint: string }; Returns: undefined };
      aceptar_normas: { Args: never; Returns: undefined };
      bloquear: { Args: { p_usuario_id: string }; Returns: undefined };
      clave_publica_push: { Args: never; Returns: string };
      denunciar: {
        Args: {
          p_grupo_id: string;
          p_mensaje_id?: number;
          p_motivo: string;
          p_usuario_id?: string;
        };
        Returns: undefined;
      };
      denuncias_pendientes: {
        Args: never;
        Returns: {
          created_at: string;
          denunciado: string | null;
          denunciado_id: string | null;
          denunciante: string | null;
          descripcion: string | null;
          grupo: string | null;
          grupo_id: string | null;
          id: number;
          mensaje_id: number | null;
          motivo: string;
          texto: string | null;
        }[];
      };
      eliminar_mi_cuenta: { Args: never; Returns: undefined };
      cambiar_empate: {
        Args: { p_edicion_id: string; p_permite_empate: boolean };
        Returns: undefined;
      };
      cambiar_vidas: { Args: { p_edicion_id: string; p_vidas: number }; Returns: undefined };
      ordenar_grupos: { Args: { p_grupos: string[] }; Returns: undefined };
      reaccionar: { Args: { p_emoji?: string; p_mensaje_id: number }; Returns: undefined };
      resolver_denuncia: { Args: { p_accion: string; p_id: number }; Returns: undefined };
      ayuda_equipos: {
        Args: { p_temporada_id: number };
        Returns: { equipo_id: number; posicion: number; puntos: number; ultimos: string }[];
      };
      cambiar_codigo: { Args: { p_grupo_id: string }; Returns: undefined };
      clasificacion_grupo: {
        Args: { p_grupo_id: string };
        Returns: {
          aciertos: number;
          fallos: number;
          ganados: number;
          jugados: number;
          nick: string;
          usuario_id: string;
          vidas: number | null;
          vidas_gastadas: number | null;
        }[];
      };
      crear_grupo: {
        Args: {
          p_descripcion: string;
          p_liga?: string;
          p_max_participantes: number;
          p_nombre: string;
          p_tipo: string;
          p_vidas?: number;
        };
        Returns: string;
      };
      echar_del_grupo: {
        Args: { p_grupo_id: string; p_usuario_id: string };
        Returns: undefined;
      };
      eliminar_grupo: { Args: { p_grupo_id: string }; Returns: undefined };
      elegir_equipo: {
        Args: { p_edicion_id: string; p_equipo_id: number };
        Returns: undefined;
      };
      empezar_edicion: {
        Args: { p_grupo_id: string; p_permite_empate: boolean };
        Returns: string;
      };
      grupos_publicos: {
        Args: Record<PropertyKey, never>;
        Returns: {
          descripcion: string;
          id: string;
          liga: string;
          max_participantes: number;
          nombre: string;
          num_miembros: number;
          vidas: number;
        }[];
      };
      mis_logros: {
        Args: Record<PropertyKey, never>;
        Returns: {
          codigo: string;
          conseguido: string | null;
          descripcion: string;
          nombre: string;
          objetivo: number;
          valor: number;
        }[];
      };
      mis_estadisticas: {
        Args: Record<PropertyKey, never>;
        Returns: { aciertos: number; fallos: number; ganados: number; jugados: number }[];
      };
      nick_disponible: { Args: { p_nick: string }; Returns: boolean };
      unirse_a_grupo_publico: { Args: { p_grupo_id: string }; Returns: string };
      ver_invitacion: {
        Args: { p_codigo: string };
        Returns: {
          descripcion: string;
          id: string;
          liga: string;
          max_participantes: number;
          nombre: string;
          num_miembros: number;
          soy_miembro: boolean;
          vidas: number;
        }[];
      };
      volver_a_entrar: { Args: { p_edicion_id: string }; Returns: undefined };
      unirse_con_codigo: { Args: { p_codigo: string }; Returns: string };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
