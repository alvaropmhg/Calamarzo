import { Linking, Platform, Share } from 'react-native';

type Invitado = { nombre: string; codigo: string };

/** La dirección pública o, si no está configurada, la que tiene abierta el navegador. */
export const urlWeb = () =>
  process.env.EXPO_PUBLIC_URL_WEB || (Platform.OS === 'web' ? window.location.origin : null);

function enlaceInvitacion(codigo: string) {
  const url = urlWeb();
  return url && `${url}/invitacion?codigo=${codigo}`;
}

function mensajeInvitacion({ nombre, codigo }: Invitado) {
  const enlace = enlaceInvitacion(codigo);
  return [
    `Únete a mi grupo «${nombre}» en Última Ronda. Cada jornada eliges un equipo y, si falla, quedas fuera.`,
    enlace && `Entra aquí: ${enlace}`,
    `Código del grupo: ${codigo}`,
  ]
    .filter(Boolean)
    .join('\n\n');
}

/** Abre WhatsApp con la invitación escrita, para elegir a quién enviarla. */
export const compartirPorWhatsApp = (grupo: Invitado) =>
  Linking.openURL(`https://wa.me/?text=${encodeURIComponent(mensajeInvitacion(grupo))}`);

/** Copia el enlace en la web o abre el menú de compartir en el móvil. Devuelve si se ha copiado. */
export async function compartirInvitacion(grupo: Invitado) {
  if (Platform.OS === 'web') {
    await navigator.clipboard.writeText(enlaceInvitacion(grupo.codigo) ?? grupo.codigo);
    return true;
  }
  await Share.share({ message: mensajeInvitacion(grupo) });
  return false;
}
