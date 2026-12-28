import { StyleSheet, View } from 'react-native';

import { Camiseta } from '@/components/camiseta';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { tituloJornada } from '@/lib/jornadas';
import type { Participante } from '@/lib/juego';

const MARCAS: Record<string, string> = { superada: '✓', fallada: '✗', pendiente: '…' };

type EleccionesProps = Pick<Participante, 'selecciones'> & { liga: string };

/** Los equipos que ha elegido alguien en un juego, de la primera jornada a la última. */
export function Elecciones({ liga, selecciones }: EleccionesProps) {
  if (selecciones.length === 0) {
    return null;
  }
  return (
    <View style={styles.selecciones}>
      {[...selecciones]
        .sort((a, b) => a.jornadas.numero - b.jornadas.numero)
        .map((s) => (
          <View
            key={s.jornada_id}
            role="img"
            aria-label={`${tituloJornada(liga, s.jornadas.numero)}: ${s.equipos.nombre_corto}, ${s.resultado}`}
            style={styles.seleccion}>
            <Camiseta equipoId={s.equipo_id} lado={20} />
            <ThemedText type="small" themeColor="textSecondary">
              {MARCAS[s.resultado]}
            </ThemedText>
          </View>
        ))}
    </View>
  );
}

const styles = StyleSheet.create({
  selecciones: { flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.two },
  seleccion: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
});
