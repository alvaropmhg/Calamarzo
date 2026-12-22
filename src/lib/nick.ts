/** La base de datos aplica la misma regla. Devuelve un mensaje si el nick no vale. */
export const revisarNick = (nick: string) =>
  /^[\p{L}\p{N}_.-]{3,20}$/u.test(nick)
    ? null
    : 'El nick debe tener de 3 a 20 letras, números, puntos o guiones, sin espacios.';
