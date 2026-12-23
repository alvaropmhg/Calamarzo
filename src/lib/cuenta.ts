import { pedirCaptcha } from '@/lib/captcha';
import { mensajeDeError } from '@/lib/errores';
import { quitarFotos, rutaFoto } from '@/lib/fotos';
import { supabase } from '@/lib/supabase';

/**
 * Elimina la cuenta y todo lo suyo. Devuelve un mensaje si algo falla.
 * Entrar otra vez comprueba la contraseña, y vale también para quien no había entrado.
 */
export async function eliminarCuenta(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
    options: { captchaToken: await pedirCaptcha() },
  });
  if (error) {
    return mensajeDeError(error);
  }
  const usuarioId = data.user.id;

  // Las fotos van antes: sin la cuenta, ya nadie tendría permiso para borrarlas.
  // Los grupos en los que no queda nadie más también se borran.
  const { data: miembros, error: falloGrupos } = await supabase
    .from('miembros_grupo')
    .select('grupo_id, usuario_id');
  if (falloGrupos) {
    return mensajeDeError(falloGrupos);
  }
  const acompanados = new Set(
    miembros.filter((m) => m.usuario_id !== usuarioId).map((m) => m.grupo_id)
  );
  const solos = miembros.filter((m) => !acompanados.has(m.grupo_id)).map((m) => m.grupo_id);
  const falloFotos = await quitarFotos([
    rutaFoto('usuarios', usuarioId),
    ...solos.map((id) => rutaFoto('grupos', id)),
  ]);
  if (falloFotos) {
    return falloFotos;
  }

  const { error: fallo } = await supabase.rpc('eliminar_mi_cuenta');
  if (fallo) {
    return mensajeDeError(fallo);
  }
  await supabase.auth.signOut({ scope: 'local' });
  return null;
}
