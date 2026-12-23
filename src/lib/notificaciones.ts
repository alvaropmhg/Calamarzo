import { Platform } from 'react-native';

import { mensajeDeError } from '@/lib/errores';
import { supabase } from '@/lib/supabase';

/**
 * Las notificaciones en este dispositivo. «bloqueadas»: la persona dijo que no en el navegador, y
 * solo se puede cambiar en sus ajustes.
 */
export type EstadoNotificaciones = 'imposible' | 'bloqueadas' | 'apagadas' | 'encendidas';

export type AjustesNotificaciones = {
  recordatorios: boolean;
  resultados: boolean;
  chat: boolean;
};

export const AJUSTES_DE_SERIE: AjustesNotificaciones = {
  recordatorios: true,
  resultados: true,
  chat: true,
};

export const pedirAjustesNotificaciones = () =>
  supabase.from('ajustes_notificaciones').select('recordatorios, resultados, chat').maybeSingle();

/** De quién son las notificaciones de este navegador, que puede usar más de una persona. */
const DUENO = 'notificaciones-de';

/** Si ya no hace falta invitar a activarlas: cerró la invitación o las apagó a propósito. */
const INVITADO = 'invitacion-notificaciones-cerrada';

const sePuede = () =>
  Platform.OS === 'web' &&
  'serviceWorker' in navigator &&
  'PushManager' in window &&
  'Notification' in window;

async function suscripcionActual() {
  const registro = await navigator.serviceWorker.getRegistration('/');
  return (await registro?.pushManager.getSubscription()) ?? null;
}

/** Si conviene invitar a activarlas en este dispositivo. */
export const hayQueInvitar = (estado: EstadoNotificaciones | null) =>
  estado === 'apagadas' && localStorage.getItem(INVITADO) === null;

export const cerrarInvitacion = () => localStorage.setItem(INVITADO, 'si');

export async function verEstado(usuarioId: string): Promise<EstadoNotificaciones> {
  if (!sePuede()) {
    return 'imposible';
  }
  if (Notification.permission === 'denied') {
    return 'bloqueadas';
  }
  const mias = localStorage.getItem(DUENO) === usuarioId;
  return mias && Notification.permission === 'granted' && (await suscripcionActual())
    ? 'encendidas'
    : 'apagadas';
}

/** Hay que llamarla al pulsar un botón: si no, el navegador no enseña la pregunta. */
export async function activar(usuarioId: string): Promise<string | null> {
  const permiso = await Notification.requestPermission();
  if (permiso !== 'granted') {
    return 'Tienes que permitirlas para recibirlas.';
  }
  return suscribir(usuarioId);
}

async function suscribir(usuarioId: string): Promise<string | null> {
  const { data: clave, error } = await supabase.rpc('clave_publica_push');
  if (error) {
    return mensajeDeError(error);
  }
  if (!clave) {
    return 'Las notificaciones todavía no están disponibles.';
  }
  let suscripcion: PushSubscription;
  try {
    await navigator.serviceWorker.register('/sw.js');
    const registro = await navigator.serviceWorker.ready;
    suscripcion = await registro.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: clave,
    });
  } catch {
    return 'Este navegador no ha podido activarlas. Prueba con otro.';
  }
  const { endpoint, keys } = suscripcion.toJSON();
  const { error: fallo } = await supabase.rpc('guardar_suscripcion', {
    p_endpoint: endpoint ?? '',
    p_p256dh: keys?.p256dh ?? '',
    p_auth: keys?.auth ?? '',
  });
  if (fallo) {
    return mensajeDeError(fallo);
  }
  localStorage.setItem(DUENO, usuarioId);
  return null;
}

export async function desactivar(): Promise<string | null> {
  const suscripcion = await suscripcionActual();
  if (suscripcion) {
    const { error } = await supabase.rpc('quitar_suscripcion', {
      p_endpoint: suscripcion.endpoint,
    });
    if (error) {
      return mensajeDeError(error);
    }
  }
  cerrarInvitacion();
  await olvidarDispositivo();
  return null;
}

/**
 * Deja de recibir aquí sin hablar con nuestro servidor, que lo borra al ver que ya no existe. Sirve
 * también cuando ya no hay sesión.
 */
export async function olvidarDispositivo() {
  if (!sePuede()) {
    return;
  }
  localStorage.removeItem(DUENO);
  await (await suscripcionActual())?.unsubscribe();
}

/** Al abrir la app: renueva las de esta persona, que el navegador puede cambiar, y quita las ajenas. */
export async function ponerAlDia(usuarioId: string) {
  if (!sePuede()) {
    return;
  }
  const dueno = localStorage.getItem(DUENO);
  if (dueno && dueno !== usuarioId) {
    await olvidarDispositivo();
  } else if (dueno && Notification.permission === 'granted') {
    await suscribir(usuarioId);
  }
}

export async function enviarPrueba(): Promise<string | null> {
  const suscripcion = await suscripcionActual();
  const { error } = await supabase.rpc('probar_notificacion', {
    p_endpoint: suscripcion?.endpoint ?? '',
  });
  return error ? mensajeDeError(error) : null;
}

/** Avisa cuando se pulsa una notificación con la web abierta. Devuelve cómo dejar de escuchar. */
export function escucharPulsadas(alPulsar: (ruta: string) => void) {
  if (!sePuede()) {
    return () => {};
  }
  const oyente = ({ data }: MessageEvent) => {
    if (typeof data?.abrir === 'string') {
      alPulsar(data.abrir);
    }
  };
  navigator.serviceWorker.addEventListener('message', oyente);
  return () => navigator.serviceWorker.removeEventListener('message', oyente);
}
