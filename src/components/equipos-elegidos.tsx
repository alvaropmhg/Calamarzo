import { StyleSheet, View } from 'react-native';

import { Camiseta } from '@/components/camiseta';
import { Icono } from '@/components/icono';
import { Tarjeta } from '@/components/tarjeta';
import { ThemedText } from '@/components/themed-text';
import { Spacing, type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { porEquipo, type EquipoElegido, type Jugada } from '@/lib/resumen';
import { useSesion } from '@/lib/sesion';
import { enLista } from '@/lib/textos';

/** Los nombres que se leen de un vistazo. En un grupo puede haber cientos de jugadores. */
const MAX_NOMBRES = 6;

const COLORES: Record<string, ThemeColor> = { superada: 'primary', fallada: 'roja' };

type EquiposElegidosProps = {
  jugadas: Jugada[];
  textoPartido: (jugada: Jugada) => string | undefined;
};

/** Cuántos fueron con cada equipo en una jornada cerrada, y quiénes. */
export function EquiposElegidos({ jugadas, textoPartido }: EquiposElegidosProps) {
  return (
    <Tarjeta titulo="Quién eligió cada equipo">
      {porEquipo(jugadas).map((equipo) => (
        <FilaEquipo
          key={equipo.seleccion?.equipo_id ?? 'ninguno'}
          equipo={equipo}
          total={jugadas.length}
          partido={textoPartido(equipo.jugadas[0])}
        />
      ))}
    </Tarjeta>
  );
}

type FilaEquipoProps = { equipo: EquipoElegido; total: number; partido?: string };

function FilaEquipo({ equipo: { seleccion, jugadas }, total, partido }: FilaEquipoProps) {
  const theme = useTheme();
  const { sesion } = useSesion();
  const color = COLORES[seleccion?.resultado ?? 'fallada'] ?? 'textSecondary';
  const cuantos = jugadas.length;
  return (
    <View style={styles.fila}>
      <View style={styles.dibujo}>
        {seleccion ? (
          <Camiseta equipoId={seleccion.equipo_id} lado={36} />
        ) : (
          <Icono nombre="reloj" lado={24} color="textSecondary" />
        )}
      </View>
      <View style={styles.datos}>
        <View style={styles.cabecera}>
          <ThemedText style={styles.nombre}>
            {seleccion?.equipos.nombre_corto ?? 'Sin equipo a tiempo'}
          </ThemedText>
          <ThemedText
            type="heading"
            aria-label={cuantos === 1 ? '1 jugador' : `${cuantos} jugadores`}>
            {cuantos}
          </ThemedText>
        </View>
        <View aria-hidden style={[styles.barra, { backgroundColor: theme.backgroundSelected }]}>
          <View
            style={[
              styles.parte,
              { backgroundColor: theme[color], width: `${(100 * cuantos) / total}%` },
            ]}
          />
        </View>
        <ThemedText type="small">{nombres(jugadas, sesion?.user.id)}</ThemedText>
        {partido && (
          <ThemedText type="small" themeColor="textSecondary">
            {partido}
          </ThemedText>
        )}
      </View>
    </View>
  );
}

/** Por ejemplo: "Tú, Marta y Javi" o "Marta, Javi, … y 12 más". */
function nombres(jugadas: Jugada[], usuarioId: string | undefined) {
  const soyYo = ({ participante }: Jugada) => participante.usuario_id === usuarioId;
  const todos = [
    ...(jugadas.some(soyYo) ? ['Tú'] : []),
    ...jugadas.filter((j) => !soyYo(j)).map((j) => j.participante.usuarios.nick),
  ];
  // «y 1 más» ocuparía lo mismo que el nombre.
  if (todos.length <= MAX_NOMBRES + 1) {
    return enLista(todos);
  }
  return enLista([...todos.slice(0, MAX_NOMBRES), `${todos.length - MAX_NOMBRES} más`]);
}

const styles = StyleSheet.create({
  fila: { flexDirection: 'row', gap: Spacing.three - Spacing.one },
  dibujo: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  datos: { flex: 1, minWidth: 0, gap: Spacing.half },
  cabecera: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  nombre: { flex: 1, minWidth: 0, fontWeight: 700 },
  barra: { height: 6, borderRadius: 3, overflow: 'hidden', marginBottom: Spacing.half },
  parte: { height: 6, borderRadius: 3 },
});
