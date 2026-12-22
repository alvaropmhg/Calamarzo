import { supabase } from '@/lib/supabase';

export const MAX_TEXTO = 500;

/** Pide los últimos mensajes de un grupo, del más antiguo al más reciente, y mi rol en él. */
export async function pedirChat(grupoId: string, usuarioId: string, cuantos: number) {
  const [miembro, mensajes] = await Promise.all([
    supabase
      .from('miembros_grupo')
      .select('rol, grupos(nombre)')
      .eq('grupo_id', grupoId)
      .eq('usuario_id', usuarioId)
      .maybeSingle(),
    supabase
      .from('mensajes')
      .select('id, usuario_id, texto, created_at, usuarios(nick)')
      .eq('grupo_id', grupoId)
      .order('id', { ascending: false })
      // Uno más, para saber si quedan mensajes anteriores.
      .limit(cuantos + 1),
  ]);
  const error = miembro.error ?? mensajes.error;
  if (error) {
    return { data: null, error };
  }
  const filas = mensajes.data ?? [];
  return {
    data: {
      miembro: miembro.data,
      hayAnteriores: filas.length > cuantos,
      mensajes: filas.slice(0, cuantos).reverse(),
    },
    error: null,
  };
}

export type Mensaje = NonNullable<
  Awaited<ReturnType<typeof pedirChat>>['data']
>['mensajes'][number];

/** Avisa cuando se escribe o se borra un mensaje. Devuelve la función para dejar de escuchar. */
export function escucharChat(grupoId: string, alCambiar: () => void) {
  const canal = supabase
    // Un nombre distinto cada vez: el canal anterior puede tardar en cerrarse.
    .channel(`chat-${grupoId}-${Math.random()}`)
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'mensajes', filter: `grupo_id=eq.${grupoId}` },
      alCambiar
    )
    // Supabase no puede filtrar por grupo los borrados.
    .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'mensajes' }, alCambiar)
    .subscribe((estado) => {
      // También al volver la conexión, por si han llegado mensajes mientras tanto.
      if (estado === 'SUBSCRIBED') {
        alCambiar();
      }
    });
  return () => {
    supabase.removeChannel(canal);
  };
}
