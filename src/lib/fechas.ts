/** Por ejemplo: "sábado, 2 de enero, 14:00". */
export const fechaYHora = (fecha: string) =>
  new Date(fecha).toLocaleString('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  });

/** Por ejemplo: "2 ene, 14:00". */
export const fechaCorta = (fecha: string) =>
  new Date(fecha).toLocaleString('es-ES', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
