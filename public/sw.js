// Recibe las notificaciones aunque la web esté cerrada. No guarda páginas ni datos.

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (evento) => evento.waitUntil(self.clients.claim()));

self.addEventListener('push', (evento) => {
  const { titulo, cuerpo, ruta, etiqueta } = evento.data.json();
  evento.waitUntil(
    // Hay que enseñarla siempre: si no, el iPhone retira el permiso.
    self.registration.showNotification(titulo, {
      body: cuerpo,
      icon: '/iconos/icono-192.png',
      badge: '/iconos/notificacion-96.png',
      tag: etiqueta,
      renotify: true,
      data: { ruta },
    })
  );
});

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
