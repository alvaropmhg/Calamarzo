import '@/lib/instalar-almacen';

import { supabase } from '@/lib/supabase';

/** El grupo de un enlace de invitación. La lista llega vacía si el código no existe. */
export const pedirInvitacion = (codigo: string) =>
  supabase.rpc('ver_invitacion', { p_codigo: codigo });

const CLAVE = 'invitacion-pendiente';

/** Se guarda mientras la persona crea su cuenta o entra, para llevarla después al grupo. */
export const invitacionPendiente = {
  leer: () => localStorage.getItem(CLAVE),
  guardar: (codigo: string) => localStorage.setItem(CLAVE, codigo),
  borrar: () => localStorage.removeItem(CLAVE),
};
