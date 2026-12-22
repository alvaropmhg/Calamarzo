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

/** Por ejemplo: "Sábado, 2 de enero". */
export function dia(fecha: string) {
  const texto = new Date(fecha).toLocaleDateString('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  return texto[0].toUpperCase() + texto.slice(1);
}

/** Por ejemplo: "14:00". */
export const hora = (fecha: string) =>
  new Date(fecha).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
