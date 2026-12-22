import { supabase } from '@/lib/supabase';

/** Todos los logros, con lo que lleva hecho la persona que ha entrado. */
export const pedirLogros = () => supabase.rpc('mis_logros');
