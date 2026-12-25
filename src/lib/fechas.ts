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

/** "Hoy", "Ayer" o el día entero. */
export function diaCercano(fecha: string, ahora: number) {
  const ayer = new Date(ahora);
  ayer.setDate(ayer.getDate() - 1);
  switch (new Date(fecha).toDateString()) {
    case new Date(ahora).toDateString():
      return 'Hoy';
    case ayer.toDateString():
      return 'Ayer';
    default:
      return dia(fecha);
  }
}

/** Por ejemplo: "14:00". */
export const hora = (fecha: string) =>
  new Date(fecha).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });

const MINUTO = 60 * 1000;

/** Por ejemplo: "Queda 1 día y 3 horas" o "Quedan 25 minutos". */
export function tiempoQueQueda(limite: string, ahora: number) {
  const minutos = Math.floor((Date.parse(limite) - ahora) / MINUTO);
  if (minutos < 1) {
    return minutos < 0 ? 'El plazo ha cerrado' : 'Queda menos de un minuto';
  }
  const partes = [
    { cuantos: Math.floor(minutos / 1440), uno: 'día', varios: 'días' },
    { cuantos: Math.floor(minutos / 60) % 24, uno: 'hora', varios: 'horas' },
    { cuantos: minutos % 60, uno: 'minuto', varios: 'minutos' },
  ];
  // Las dos mayores bastan: con días por delante, los minutos sobran.
  const primera = partes.findIndex(({ cuantos }) => cuantos > 0);
  const visibles = partes.slice(primera, primera + 2).filter(({ cuantos }) => cuantos > 0);
  const texto = visibles
    .map(({ cuantos, uno, varios }) => `${cuantos}\u00a0${cuantos === 1 ? uno : varios}`)
    .join(' y ');
  return `${partes[primera].cuantos === 1 ? 'Queda' : 'Quedan'} ${texto}`;
}

/** Por ejemplo: "diciembre de 2026". */
export const mesYAno = (fecha: string) =>
  new Date(fecha).toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
