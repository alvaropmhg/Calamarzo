import { supabase } from '@/lib/supabase';

export const MOTIVOS = [
  { valor: 'insultos', titulo: 'Insultos o acoso' },
  { valor: 'odio', titulo: 'Odio o amenazas' },
  { valor: 'sexual', titulo: 'Contenido sexual' },
  { valor: 'perfil', titulo: 'Nombre o foto' },
  { valor: 'engano', titulo: 'Spam o engaño' },
  { valor: 'otro', titulo: 'Otro motivo' },
];

/** Una fila si la persona que ha entrado revisa denuncias, o ninguna. */
export const pedirSiModero = () => supabase.from('moderadores').select('usuario_id');

export const pedirDenuncias = () => supabase.rpc('denuncias_pendientes');

export type Denuncia = NonNullable<Awaited<ReturnType<typeof pedirDenuncias>>['data']>[number];

export type AccionDenuncia =
  | 'descartar'
  | 'borrar_mensaje'
  | 'restablecer_perfil'
  | 'eliminar_grupo'
  | 'suspender';
