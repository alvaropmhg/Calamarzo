import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

/** Lo que da Chrome para instalar la web con un botón. No está en los tipos de TypeScript. */
type AvisoInstalar = Event & { prompt: () => Promise<{ outcome: 'accepted' | 'dismissed' }> };

/**
 * Cómo se añade la web a la pantalla de inicio en este dispositivo: con un botón, o a mano desde
 * el menú del navegador. Es null si no hace falta ayuda: en un ordenador, en la app o si ya se ha
 * abierto desde el icono.
 */
export type FormaDeInstalar = 'boton' | 'android' | 'iphone' | null;

const CERRADA = 'ayuda-pantalla-inicio-cerrada';

let aviso: AvisoInstalar | null = null;
let instalada = false;
const oyentes = new Set<() => void>();
const avisarCambio = () => oyentes.forEach((oyente) => oyente());

if (Platform.OS === 'web' && typeof window !== 'undefined') {
  // El navegador lo envía una sola vez, así que se escucha desde el principio.
  window.addEventListener('beforeinstallprompt', (evento) => {
    evento.preventDefault();
    aviso = evento as AvisoInstalar;
    avisarCambio();
  });
  window.addEventListener('appinstalled', () => {
    instalada = true;
    avisarCambio();
  });
}

function forma(): FormaDeInstalar {
  if (Platform.OS !== 'web' || instalada) {
    return null;
  }
  // El iPhone lo dice con `standalone`, que tampoco está en los tipos.
  if (
    window.matchMedia('(display-mode: standalone)').matches ||
    ('standalone' in navigator && navigator.standalone)
  ) {
    return null;
  }
  const { userAgent, maxTouchPoints } = navigator;
  // El iPad dice que es un Mac, pero los Mac no tienen pantalla táctil.
  if (/iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1)) {
    return 'iphone';
  }
  if (/Android/.test(userAgent)) {
    return aviso ? 'boton' : 'android';
  }
  return null;
}

function escuchar(oyente: () => void) {
  oyentes.add(oyente);
  return () => {
    oyentes.delete(oyente);
  };
}

export const useFormaDeInstalar = () => useSyncExternalStore(escuchar, forma, () => null);

/** Si la persona ha cerrado la ayuda en este navegador. */
export const useAyudaCerrada = () =>
  useSyncExternalStore(
    escuchar,
    () => localStorage.getItem(CERRADA) !== null,
    () => true
  );

/** Abre la pregunta del navegador. Solo vale una vez; si se rechaza, quedan los pasos a mano. */
export async function instalar() {
  const pregunta = aviso;
  if (!pregunta) {
    return;
  }
  const { outcome } = await pregunta.prompt();
  aviso = null;
  instalada = outcome === 'accepted';
  avisarCambio();
}

export function cerrarAyuda() {
  localStorage.setItem(CERRADA, 'si');
  avisarCambio();
}
