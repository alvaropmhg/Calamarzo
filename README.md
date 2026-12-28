# Última Ronda

Juego de supervivencia de fútbol por grupos: cada jornada eliges un equipo y, si pierde, quedas eliminado.

## Tecnología

- **TypeScript**
- **Expo (React Native) con Expo Router**: el mismo código genera la web y las apps de Android e iPhone.

## Empezar

Necesitas Node.js 22 o posterior.

```bash
npm install
npm run web        # abre la web en local
npm run android    # abre la app en Android
npm run ios        # abre la app en iPhone (el simulador necesita un Mac)
```

## Base de datos

Usa [Supabase](https://supabase.com). Para conectar la app:

1. Aplica en tu proyecto los archivos de `supabase/migrations/`, en orden.
2. Copia `.env.example` como `.env.local` y pon la dirección y la clave publicable del proyecto.

### Partidos de las ligas

La función `supabase/functions/sincronizar-liga` trae el calendario, los resultados y la clasificación de
[football-data.org](https://www.football-data.org) cada 15 minutos. Para activarla:

1. Despliega la función sin verificación de JWT (comprueba su propia clave).
2. Guarda la clave de football-data.org como secreto `FOOTBALL_DATA_TOKEN` de las funciones.
3. Guarda la dirección del proyecto en Vault:
   `select vault.create_secret('https://<proyecto>.supabase.co', 'url_proyecto');`

Para añadir otra liga, inserta su código de football-data.org en la tabla `ligas`. Cuando tenga los
partidos cargados y las camisetas en `src/lib/camisetas.ts`, pon `activa` a `true` para mostrarla.

La Champions (`CL`) tiene eliminatorias, y sus cruces no llegan hasta cada sorteo. Cada temporada, cuando
estén cargadas las 8 jornadas de la fase de liga, inserta las jornadas 9 a 17 con las fechas de la UEFA,
como en la migración `eliminatorias_de_champions`. Sin ellas, los juegos acabarían en la jornada 8.

### Notificaciones

La función `supabase/functions/enviar-notificaciones` las envía a los móviles con Web Push. Despliégala
sin verificación de JWT (comprueba su propia clave) y llámala una vez con `select privado.pedir_envio();`:
crea sus claves y las guarda en Vault. No las cambies: dejarían de llegar a quien ya las tiene activadas.

### Copia de seguridad

Cada 6 horas, la función `supabase/functions/copia-de-seguridad` guarda los datos y las fotos en otro
proyecto de Supabase. Allí quedan todas las copias de 3 días y una al día hasta los 30. Si pasa más de
un día sin copia, llega una notificación a quien modera. Las copias llevan datos personales: no las
subas nunca a este repositorio.

Para ponerla en marcha:

1. En el proyecto de las copias, ejecuta `supabase/copias/guardar.sql`.
2. En el de la app, guarda en Vault `copia_url` y `copia_apikey` (dirección y clave publicable del
   proyecto de las copias) y `copia_clave` (una clave larga al azar).
3. En el de las copias, guarda la huella SHA-256 de esa clave en `copias.acceso`.
4. Despliega la función sin verificación de JWT y pruébala con `select privado.pedir_copia();`.

Para recuperarlo todo, el propio proyecto de las copias puede pasar a ser el de la app: aplica en él las
migraciones, ejecuta `supabase/copias/restaurar.sql` y llama a `privado.restaurar(datos)` con la copia
elegida de `copias.copias`. Vuelven las cuentas con sus contraseñas, los grupos y los juegos. Después
hay que:

- volver a borrar las cuentas eliminadas desde la fecha de la copia;
- subir las fotos de `copias.fotos` al almacén `fotos`;
- configurar de nuevo Vault, las funciones y los emails, y cambiar la dirección en la web;
- pedir a cada jugador que active otra vez las notificaciones, porque las claves son nuevas.

### Emails

Sin un servidor de correo propio, Supabase solo envía emails al equipo del proyecto. En su panel, dentro
de Authentication:

1. Activa el SMTP propio y pon los datos del servidor. La contraseña se guarda solo en ese panel.
2. Copia los textos de `supabase/plantillas/`: `confirmar-email.html` en «Confirm signup» y
   `recuperar-contrasena.html` en «Reset password». La app pide el código que llevan, no un enlace.

### Protección contra robots

Usa [Cloudflare Turnstile](https://developers.cloudflare.com/turnstile/), gratuito. Supabase la exige al
crear la cuenta, entrar, recuperar la contraseña y pedir otro código. El orden importa: si se activa en
Supabase antes de publicar la web con su clave, nadie podrá entrar.

1. En el panel de Cloudflare, dentro de Turnstile, crea un widget en modo «Managed» con el dominio de la
   web y `localhost`.
2. Pon la «Site Key» en `src/constants/captcha.ts` y publica la web.
3. En Supabase, en los [ajustes de protección](https://supabase.com/dashboard/project/_/auth/protection), activa «Enable CAPTCHA protection», elige Turnstile y
   pega la «Secret Key». Esa clave no va nunca en este repositorio.

Si algo falla, desactívala en Supabase: la web sigue funcionando sin ella. Las apps de Android e iPhone
todavía no la tienen (`src/lib/captcha.ts`).

### Denuncias

Las denuncias las revisa quien esté en la tabla `moderadores`, desde «Revisar denuncias» en su perfil.
Para añadir a alguien: `insert into moderadores (usuario_id) select id from usuarios where nick = '<nick>';`

El nombre y el email de la política de privacidad están en `src/constants/contacto.ts`. Las palabras
que no se pueden escribir, en la tabla `privado.palabras_prohibidas`.

## Comprobar y publicar

```bash
npm run typecheck  # revisa los tipos
npm run lint       # revisa el estilo
npm run build:web  # genera la web en dist/
```

La web se publica en Cloudflare Workers con `wrangler.jsonc`. En el panel de Cloudflare, importa el
repositorio y pon `ultima-ronda` como nombre, `npm run build:web` como comando de compilación y
`npx wrangler deploy` como comando de publicación. Las variables `EXPO_PUBLIC_` de `.env.example` van
en las variables de compilación. Cada cambio en `main` se publica solo.

`public/_headers` limita a qué servidores se conecta la web. Si añades otro servicio, ponlo ahí.

## Estructura

- `src/app/`: pantallas; cada archivo es una ruta
- `src/lib/`: conexión con la base de datos y sesión
- `supabase/migrations/`: tablas y permisos de la base de datos
- `src/components/`: componentes compartidos
- `src/constants/theme.ts`: colores y espaciados
