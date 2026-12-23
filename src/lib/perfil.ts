import { supabase } from '@/lib/supabase';

export const pedirPerfil = (usuarioId: string) =>
  supabase.from('usuarios').select('nick, normas_aceptadas_en').eq('id', usuarioId).single();
