import { createContext, type PropsWithChildren } from 'react';
import { View, type ViewProps } from 'react-native';

import { Colors } from '@/constants/theme';

export type Fondo = 'campo' | 'amarilla' | 'oscura';

/** El fondo de marca sobre el que se está dibujando, o null si es el normal de la página. */
export const SuperficieContext = createContext<Fondo | null>(null);

/**
 * Bloque de césped, amarillo u oscuro, igual en el modo claro y en el oscuro. Lo que lleva dentro usa los colores
 * que se leen sobre él, sin tener que pedirlos.
 */
export function Superficie({
  fondo,
  style,
  children,
  ...props
}: PropsWithChildren<ViewProps & { fondo: Fondo }>) {
  return (
    <SuperficieContext value={fondo}>
      <View
        // En la web, global.css cambia con esta marca el borde del teclado y el ratón.
        {...{ dataSet: { superficie: fondo } }}
        style={[{ backgroundColor: Colors[fondo].background }, style]}
        {...props}>
        {children}
      </View>
    </SuperficieContext>
  );
}
