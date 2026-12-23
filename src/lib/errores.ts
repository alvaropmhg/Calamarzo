import { EMAIL_CONTACTO } from '@/constants/contacto';
import { hayBaseDeDatos } from '@/lib/supabase';

const MENSAJES: Record<string, string> = {
  invalid_credentials: 'El email o la contraseña no son correctos.',
  email_not_confirmed: 'Confirma tu email con el código que te enviamos y vuelve a entrar.',
  user_already_exists: 'Ya hay una cuenta con ese email.',
  email_address_not_authorized: 'Todavía no podemos enviar emails a esa dirección.',
  email_address_invalid: 'Ese email no es válido.',
  validation_failed: 'Revisa el email y la contraseña.',
  user_banned: `Tu cuenta está suspendida. Si crees que es un error, escribe a ${EMAIL_CONTACTO}.`,
  otp_expired: 'El código no es correcto o ha caducado.',
  weak_password: 'Elige una contraseña más difícil de adivinar.',
  same_password: 'La contraseña nueva debe ser distinta de la actual.',
  captcha_failed:
    'No hemos podido comprobar que no eres un robot. Recarga la página y prueba otra vez.',
  over_email_send_rate_limit: 'Hemos enviado demasiados emails. Prueba dentro de un rato.',
  over_request_rate_limit: 'Demasiados intentos. Prueba dentro de un rato.',
};

/** Convierte un error de Supabase en un mensaje para la persona. */
export function mensajeDeError(error: { code?: string; message: string }) {
  if (!hayBaseDeDatos) {
    return 'La app todavía no está conectada a su base de datos.';
  }
  // P0001: mensajes en español escritos en nuestras funciones de la base de datos.
  if (error.code === 'P0001') {
    return error.message;
  }
  return MENSAJES[error.code ?? ''] ?? 'Algo ha fallado. Comprueba tu conexión y prueba otra vez.';
}
