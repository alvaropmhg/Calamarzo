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

## Comprobar y publicar

```bash
npm run typecheck  # revisa los tipos
npm run lint       # revisa el estilo
npm run build:web  # genera la web en dist/
```

## Estructura

- `src/app/`: pantallas; cada archivo es una ruta
- `src/components/`: componentes compartidos
- `src/constants/theme.ts`: colores y espaciados
