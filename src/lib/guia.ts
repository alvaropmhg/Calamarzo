const VISTA = 'guia-rapida-vista:';

/** Si esta persona ya ha cerrado la guía en este dispositivo. */
export const guiaVista = (usuarioId: string) => localStorage.getItem(VISTA + usuarioId) !== null;

export const recordarGuiaVista = (usuarioId: string) =>
  localStorage.setItem(VISTA + usuarioId, 'si');
