// Recibe las notificaciones aunque la web esté cerrada. No guarda páginas ni datos.

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (evento) => evento.waitUntil(self.clients.claim()));

self.addEventListener('push', (evento) => {
  evento.waitUntil(ensenar(evento.data.json()));
});

async function ensenar({ titulo, cuerpo, ruta, etiqueta }) {
  // Los mensajes de un mismo chat se juntan en una sola, que suena con el primero.
  const esChat = etiqueta.startsWith('chat-');
  const [anterior] = await self.registration.getNotifications({ tag: etiqueta });
  const cuantas = (anterior?.data?.cuantas ?? 0) + 1;
  const ventanas = await self.clients.matchAll({ type: 'window' });
  // Hay que enseñarla siempre: si no, el iPhone retira el permiso.
  await self.registration.showNotification(titulo, {
    body: esChat && cuantas > 1 ? `${cuantas} mensajes nuevos\n${cuerpo}` : cuerpo,
    icon: '/iconos/icono-192.png',
    badge: '/iconos/notificacion-96.png',
    tag: etiqueta,
    renotify: !esChat,
    // Los del chat, sin sonido si la persona ya está mirando la web.
    silent: esChat && ventanas.some((ventana) => ventana.visibilityState === 'visible'),
    data: { ruta, cuantas },
  });
}

self.addEventListener('notificationclick', (evento) => {
  evento.notification.close();
  evento.waitUntil(abrir(evento.notification.data.ruta));
});

async function abrir(ruta) {
  const ventanas = await self.clients.matchAll({ type: 'window' });
  const ventana = ventanas.find((v) => v.visibilityState === 'visible') ?? ventanas[0];
  if (!ventana) {
    return self.clients.openWindow(ruta);
  }
  await ventana.focus();
  // La web cambia de pantalla sin recargarse.
  ventana.postMessage({ abrir: ruta });
}
