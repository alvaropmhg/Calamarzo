import { useLocalSearchParams } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';

import { Cabezal } from '@/components/cabezal';
import { ConFoto } from '@/components/con-foto';
import { Elecciones } from '@/components/elecciones';
import { Cargando, Vacio } from '@/components/estado';
import { MensajeError } from '@/components/mensaje-error';
import { Pantalla } from '@/components/pantalla';
import { Tarjeta } from '@/components/tarjeta';
import { ThemedText } from '@/components/themed-text';
import { useConsulta } from '@/hooks/use-consulta';
import { useFotos } from '@/hooks/use-fotos';
import { rutaFoto } from '@/lib/fotos';
import { pedirJuegoTerminado, porJornada, textoGanadores, textoJornadas } from '@/lib/historial';
import { nombreJornada } from '@/lib/jornadas';
import type { Edicion, Participante } from '@/lib/juego';
import { useSesion } from '@/lib/sesion';
import { enLista } from '@/lib/textos';

export function generateMetadata(): Metadata {
  return { title: 'Juego terminado | Última Ronda' };
}

export default function HistorialScreen() {
  const { juego = '' } = useLocalSearchParams<{ id?: string; juego?: string }>();
  // Sin juego en la dirección, no hay nada que pedir.
  const pedir = useCallback(
    async () => (juego ? pedirJuegoTerminado(juego) : { data: [], error: null }),
    [juego]
  );
  const { datos: juegos, error } = useConsulta(pedir, `terminado:${juego}`);

  const edicion = juegos?.[0];
  if (!edicion) {
    return (
      <Pantalla>
        {error ? (
          <MensajeError>{error}</MensajeError>
        ) : juegos ? (
          <Vacio titulo="No encontramos este juego" texto="No existe o no formas parte del grupo." />
        ) : (
          <Cargando />
        )}
      </Pantalla>
    );
  }
  return <JuegoTerminado edicion={edicion} error={error} />;
}

function JuegoTerminado({ edicion, error }: { edicion: Edicion; error: string | null }) {
  const { sesion } = useSesion();
  const { fotos } = useFotos(edicion.participantes.map((p) => rutaFoto('usuarios', p.usuario_id)));
  const { ganadores, caidos } = porJornada(edicion);
  const titulo = textoGanadores(edicion.participantes, sesion?.user.id);
  const yo = edicion.participantes.find((p) => p.usuario_id === sesion?.user.id);
  const { liga } = edicion.temporadas;

  const fila = (participante: Participante) => (
    <Fila
      key={participante.id}
      liga={liga}
      participante={participante}
      soyYo={participante === yo}
      foto={fotos[rutaFoto('usuarios', participante.usuario_id)]}
    />
  );

  return (
    <Pantalla
      cabezal={
        <Cabezal
          sobre={`${edicion.temporadas.ligas.nombre} · ${textoJornadas(edicion)}`}
          titulo={titulo}
          tituloLargo={titulo.length > 14}>
          {yo?.estado === 'eliminado' && yo.eliminado_en !== null && (
            <ThemedText themeColor="textSecondary">
              Tú caíste en la {nombreJornada(liga, yo.eliminado_en)}.
            </ThemedText>
          )}
        </Cabezal>
      }>
      <MensajeError>{error}</MensajeError>
      {ganadores.length > 0 && (
        <Tarjeta titulo={ganadores.length === 1 ? 'Ganó' : `Ganaron (${ganadores.length})`}>
          {ganadores.map(fila)}
        </Tarjeta>
      )}
      {caidos.map(({ jornada, quienes }) => (
        <Tarjeta
          key={jornada}
          titulo={
            quienes.length === 1
              ? `Cayó en la ${nombreJornada(liga, jornada)}`
              : `Cayeron en la ${nombreJornada(liga, jornada)} (${quienes.length})`
          }>
          {quienes.map(fila)}
        </Tarjeta>
      ))}
      {/* Lo exigen las condiciones de football-data.org. */}
      <ThemedText type="small" themeColor="textSecondary">
        Football data provided by the Football-Data.org API
      </ThemedText>
    </Pantalla>
  );
}

type FilaProps = { liga: string; participante: Participante; soyYo: boolean; foto?: string };

function Fila({ liga, participante, soyYo, foto }: FilaProps) {
  const { usuarios, selecciones, eliminado_en: caida, perdonadas } = participante;
  const ultima = selecciones.find((s) => s.jornadas.numero === caida);
  const vidas = [...perdonadas].sort((a, b) => a - b).map((numero) => nombreJornada(liga, numero));
  return (
    <ConFoto uri={foto} nombre={usuarios.nick}>
      <ThemedText style={styles.nick}>
        {usuarios.nick}
        {soyYo && ' (tú)'}
      </ThemedText>
      {caida !== null && (
        <ThemedText type="small">
          {participante.estado === 'ganador' && `Aguantó hasta la ${nombreJornada(liga, caida)}. `}
          {ultima ? `Falló con ${ultima.equipos.nombre_corto}` : 'No eligió equipo a tiempo'}
        </ThemedText>
      )}
      {vidas.length > 0 && (
        <ThemedText type="small" themeColor="gold">
          {vidas.length === 1
            ? `Gastó una vida en la ${vidas[0]}`
            : `Gastó ${vidas.length} vidas: ${enLista(vidas)}`}
        </ThemedText>
      )}
      <View style={styles.elecciones}>
        {/* Lo que alguien eligió para después del final no llegó a jugarse. */}
        <Elecciones liga={liga} selecciones={selecciones.filter((s) => s.resultado !== 'pendiente')} />
      </View>
    </ConFoto>
  );
}

const styles = StyleSheet.create({
  nick: { fontWeight: 700 },
  elecciones: { marginTop: 2 },
});
