import { supabase } from '@/lib/supabase';

export const MAX_TEXTO = 500;

/** Los emojis para reaccionar, en su orden. La base de datos solo admite estos. */
export const REACCIONES = [
  { emoji: '👍', nombre: 'me gusta' },
  { emoji: '❤️', nombre: 'corazón' },
  { emoji: '😂', nombre: 'risa' },
  { emoji: '😮', nombre: 'sorpresa' },
  { emoji: '😢', nombre: 'pena' },
  { emoji: '🦑', nombre: 'calamar' },
] as const;

/** Pide los últimos mensajes de un grupo, del más antiguo al más reciente. */
export async function pedirChat(grupoId: string, cuantos: number) {
  const { data, error } = await supabase
    .from('mensajes')
    .select(
      `id, usuario_id, texto, created_at, responde_a, usuarios(nick),
      original:responde_a(id, texto, usuarios(nick)),
      reacciones(emoji, usuario_id, usuarios(nick))`
    )
    .eq('grupo_id', grupoId)
    .order('id', { ascending: false })
    // Uno más, para saber si quedan mensajes anteriores.
    .limit(cuantos + 1);
  if (error) {
    return { data: null, error };
  }
  return {
    data: {
      hayAnteriores: data.length > cuantos,
      mensajes: data.slice(0, cuantos).reverse(),
    },
    error: null,
  };
}

export type Mensaje = NonNullable<
  Awaited<ReturnType<typeof pedirChat>>['data']
>['mensajes'][number];

/** Quien sale del grupo deja de verse, aunque lo que escribió siga en el chat. */
export const nickDe = (cosa: { usuarios: { nick: string } | null }) => cosa.usuarios?.nick ?? null;

/** Pone o cambia mi reacción a un mensaje. Con `null`, la quita. */
export const reaccionar = (mensajeId: number, emoji: string | null) =>
  supabase.rpc('reaccionar', { p_mensaje_id: mensajeId, p_emoji: emoji ?? undefined });

/** Avisa cuando cambia algún mensaje o reacción. Devuelve la función para dejar de escuchar. */
export function escucharChat(grupoId: string, alCambiar: () => void) {
  const filter = `grupo_id=eq.${grupoId}`;
  const canal = supabase
    // Un nombre distinto cada vez: el canal anterior puede tardar en cerrarse.
    .channel(`chat-${grupoId}-${Math.random()}`)
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'mensajes', filter },
      alCambiar
    )
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'reacciones', filter },
      alCambiar
    )
    .on(
      'postgres_changes',
      { event: 'UPDATE', schema: 'public', table: 'reacciones', filter },
      alCambiar
    )
    // Supabase no puede filtrar por grupo los borrados.
    .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'mensajes' }, alCambiar)
    .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'reacciones' }, alCambiar)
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
