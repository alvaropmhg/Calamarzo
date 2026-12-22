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

## Comprobar y publicar

```bash
npm run typecheck  # revisa los tipos
npm run lint       # revisa el estilo
npm run build:web  # genera la web en dist/
```

## Estructura

- `src/app/`: pantallas; cada archivo es una ruta
- `src/lib/`: conexión con la base de datos y sesión
- `supabase/migrations/`: tablas y permisos de la base de datos
- `src/components/`: componentes compartidos
- `src/constants/theme.ts`: colores y espaciados
