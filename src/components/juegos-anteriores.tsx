import { Link } from 'expo-router';
import { useCallback } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icono } from '@/components/icono';
import { MensajeError } from '@/components/mensaje-error';
import { Tarjeta } from '@/components/tarjeta';
import { ThemedText } from '@/components/themed-text';
import { Radio, Spacing } from '@/constants/theme';
import { useConsulta } from '@/hooks/use-consulta';
import { useTheme } from '@/hooks/use-theme';
import { mesYAno } from '@/lib/fechas';
import { pedirHistorial, textoGanadores, type JuegoAnterior } from '@/lib/historial';
import { useSesion } from '@/lib/sesion';

/** Los juegos terminados del grupo. Cada uno lleva a su detalle. */
export function JuegosAnteriores({ grupoId }: { grupoId: string }) {
  const { sesion } = useSesion();
  const pedir = useCallback(() => pedirHistorial(grupoId), [grupoId]);
  const { datos: juegos, error } = useConsulta(pedir, `historial:${grupoId}`);

  if (!juegos?.length) {
    return <MensajeError>{error}</MensajeError>;
  }
  return (
    <Tarjeta titulo="Juegos anteriores">
      <MensajeError>{error}</MensajeError>
      <View style={styles.lista}>
        {juegos.map((juego) => (
          <FilaJuego key={juego.id} grupoId={grupoId} juego={juego} usuarioId={sesion?.user.id} />
        ))}
      </View>
    </Tarjeta>
  );
}

type FilaJuegoProps = { grupoId: string; juego: JuegoAnterior; usuarioId: string | undefined };

function FilaJuego({ grupoId, juego, usuarioId }: FilaJuegoProps) {
  const theme = useTheme();
  const { inicio, participantes, temporadas } = juego;
  const liga = temporadas.ligas.nombre;
  return (
    <Link
      href={{ pathname: '/grupos/historial', params: { id: grupoId, juego: juego.id } }}
      asChild>
      <Pressable style={{ ...styles.fila, backgroundColor: theme.background }}>
        <Icono nombre="trofeo" color="gold" />
        <View style={styles.textos}>
          <ThemedText style={styles.ganador}>{textoGanadores(participantes, usuarioId)}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {inicio.limite ? `${liga} · ${mesYAno(inicio.limite)}` : liga}
          </ThemedText>
        </View>
        <Icono nombre="siguiente" lado={20} color="textSecondary" />
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  lista: { gap: Spacing.two },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three - Spacing.one,
    padding: Spacing.three - Spacing.one,
    borderRadius: Radio.medio,
  },
  textos: { flex: 1 },
  ganador: { fontWeight: 700 },
});
