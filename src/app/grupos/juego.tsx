import { useLocalSearchParams } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';

import { Camiseta } from '@/components/camiseta';
import { ConFoto } from '@/components/con-foto';
import { ElegirEquipo } from '@/components/elegir-equipo';
import { MensajeError } from '@/components/mensaje-error';
import { Pantalla } from '@/components/pantalla';
import { Tarjeta } from '@/components/tarjeta';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useConsulta } from '@/hooks/use-consulta';
import { useFotos } from '@/hooks/use-fotos';
import { rutaFoto } from '@/lib/fotos';
import { pedirJuego, type Edicion, type Participante } from '@/lib/juego';
import { useSesion } from '@/lib/sesion';

export function generateMetadata(): Metadata {
  return { title: 'Juego | Última Ronda' };
}

const MARCAS: Record<string, string> = { superada: '✓', fallada: '✗', pendiente: '…' };

/** Primero quien ha ganado, luego quien sigue y después quien llegó más lejos. */
function ordenar(participantes: Participante[]) {
  const puesto = (p: Participante) =>
    p.estado === 'ganador' ? 1000 : p.estado === 'vivo' ? 999 : (p.eliminado_en ?? 0);
  return [...participantes].sort((a, b) => puesto(b) - puesto(a));
}

function textoEstado(edicion: Edicion, yo: Participante | undefined) {
  if (!yo) {
    return 'No juegas esta vez, porque entraste en el grupo con el juego ya empezado.';
  }
  if (yo.estado === 'ganador') {
    const ganadores = edicion.participantes.filter((p) => p.estado === 'ganador').length;
    return ganadores > 1 ? '¡Has ganado, junto con otros jugadores!' : '¡Has ganado!';
  }
  if (yo.estado === 'eliminado') {
    return `Quedaste fuera en la jornada ${yo.eliminado_en}.`;
  }
  return 'Sigues en juego.';
}

export default function JuegoScreen() {
  const { id = '' } = useLocalSearchParams<{ id?: string }>();
  const { sesion } = useSesion();
  const pedir = useCallback(() => pedirJuego(id), [id]);
  const { datos, error, recargar } = useConsulta(pedir);
  const { fotos } = useFotos(
    datos?.edicion?.participantes.map((p) => rutaFoto('usuarios', p.usuario_id)) ?? []
  );

  if (!datos) {
    return (
      <Pantalla>
        <MensajeError>{error}</MensajeError>
        {!error && <ThemedText themeColor="textSecondary">Cargando…</ThemedText>}
      </Pantalla>
    );
  }
  const { edicion, jornada } = datos;
  if (!edicion) {
    return (
      <Pantalla>
        <ThemedText>Este grupo todavía no ha empezado el juego.</ThemedText>
      </Pantalla>
    );
  }
  const yo = edicion.participantes.find((p) => p.usuario_id === sesion?.user.id);
  const activa = edicion.estado === 'activa';

  return (
    <Pantalla>
      <ThemedText type="subtitle" role="heading" aria-level={1}>
        {activa ? 'En juego' : 'Juego terminado'}
      </ThemedText>
      <ThemedText>{textoEstado(edicion, yo)}</ThemedText>
      <ThemedText themeColor="textSecondary">
        {edicion.permite_empate
          ? 'Sigues si tu equipo gana o empata.'
          : 'Sigues solo si tu equipo gana.'}{' '}
        No puedes repetir equipo.
      </ThemedText>
      <MensajeError>{error}</MensajeError>
      {activa && yo?.estado === 'vivo' && jornada && (
        <ElegirEquipo edicionId={edicion.id} jornada={jornada} yo={yo} onElegido={recargar} />
      )}
      <Tarjeta titulo="Jugadores">
        <ThemedText type="small" themeColor="textSecondary">
          Lo que eligen los demás se ve cuando acaba el plazo de cada jornada.
        </ThemedText>
        {ordenar(edicion.participantes).map((participante) => (
          <ConFoto
            key={participante.id}
            uri={fotos[rutaFoto('usuarios', participante.usuario_id)]}
            nombre={participante.usuarios.nick}>
            <ThemedText>
              {participante.usuarios.nick}
              {participante.id === yo?.id && ' (tú)'}
              {participante.estado === 'ganador' && ' · ha ganado'}
              {participante.estado === 'vivo' && ' · sigue'}
              {participante.estado === 'eliminado' &&
                ` · fuera en la jornada ${participante.eliminado_en}`}
            </ThemedText>
            {participante.selecciones.length > 0 && (
              <View style={styles.selecciones}>
                {[...participante.selecciones]
                  .sort((a, b) => a.jornadas.numero - b.jornadas.numero)
                  .map((s) => (
                    <View key={s.jornada_id} style={styles.seleccion}>
                      <Camiseta equipoId={s.equipo_id} lado={20} />
                      <ThemedText type="small" themeColor="textSecondary">
                        J{s.jornadas.numero} {s.equipos.nombre_corto} {MARCAS[s.resultado]}
                      </ThemedText>
                    </View>
                  ))}
              </View>
            )}
          </ConFoto>
        ))}
      </Tarjeta>
      {/* Lo exigen las condiciones de football-data.org. */}
      <ThemedText type="small" themeColor="textSecondary">
        Football data provided by the Football-Data.org API
      </ThemedText>
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  selecciones: { flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.three },
  seleccion: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
});
