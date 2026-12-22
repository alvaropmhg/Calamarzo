/** Devuelve un mensaje si la contraseña no vale. */
export const revisarContrasena = (contrasena: string) =>
  contrasena.length < 8 ? 'La contraseña debe tener al menos 8 caracteres.' : null;
