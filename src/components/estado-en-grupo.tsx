import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Camiseta } from '@/components/camiseta';
import { Icono } from '@/components/icono';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useAhora } from '@/hooks/use-ahora';
import { tiempoQueQueda } from '@/lib/fechas';
import type { MiJuego } from '@/lib/juego';

/** Si está esperando a que elija equipo o a que vuelva a entrar. */
export const meToca = ({ estado, equipo, limite, vuelta }: MiJuego) =>
  Boolean(vuelta || (estado === 'vivo' && limite && !equipo));

/** Lo que me toca hacer en el juego de un grupo, para verlo sin abrirlo. */
export function EstadoEnGrupo({ juego }: { juego: MiJuego }) {
  const ahora = useAhora();
  const { estado, equipo, equipo_id: equipoId, limite, vivos, elegidos, vuelta } = juego;

  if (vuelta) {
    return (
      <Fila icono={<Icono nombre="reloj" lado={18} color="gold" />}>
        <ThemedText type="smallBold" themeColor="gold">
          Puedes volver a entrar
        </ThemedText>
        <Detalle>{tiempoQueQueda(vuelta, ahora)}</Detalle>
      </Fila>
    );
  }
  if (estado !== 'vivo') {
    return <Detalle>{estado ? 'Has quedado fuera' : 'No juegas esta vez'}</Detalle>;
  }
  // Ya no quedan jornadas por elegir: solo falta que acabe el juego.
  if (!limite) {
    return null;
  }
  // Con espacios que no se parten, para que la cifra no quede suelta en otra línea.
  const cuantos = `${elegidos === 1 ? 'Ha' : 'Han'} elegido ${elegidos}\u00a0de\u00a0${vivos}`;
  return equipo && equipoId ? (
    <Fila icono={<Camiseta equipoId={equipoId} lado={18} />}>
      <ThemedText type="smallBold" themeColor="accent">
        Has elegido {equipo}
      </ThemedText>
      <Detalle>{cuantos}</Detalle>
    </Fila>
  ) : (
    <Fila icono={<Icono nombre="reloj" lado={18} color="gold" />}>
      <ThemedText type="smallBold" themeColor="gold">
        Te falta elegir
      </ThemedText>
      <Detalle>{tiempoQueQueda(limite, ahora)}</Detalle>
      <Detalle>{cuantos}</Detalle>
    </Fila>
  );
}

function Fila({ icono, children }: { icono: ReactNode; children: ReactNode }) {
  return (
    <View style={styles.fila}>
      <View style={styles.icono}>{icono}</View>
      <View style={styles.textos}>{children}</View>
    </View>
  );
}

function Detalle({ children }: { children: ReactNode }) {
  return (
    <ThemedText type="small" themeColor="textSecondary">
      {children}
    </ThemedText>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: 'row', gap: Spacing.two },
  icono: { width: 18, height: 20, justifyContent: 'center' },
  textos: { flex: 1 },
});
