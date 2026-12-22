import { supabase } from '@/lib/supabase';

export const pedirPerfil = (usuarioId: string) =>
  supabase.from('usuarios').select('nick').eq('id', usuarioId).single();
