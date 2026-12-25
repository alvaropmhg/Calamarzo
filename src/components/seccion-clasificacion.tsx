import { useCallback, type PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';

import { ConFoto } from '@/components/con-foto';
import { Cargando, Vacio } from '@/components/estado';
import { JuegosAnteriores } from '@/components/juegos-anteriores';
import { MensajeError } from '@/components/mensaje-error';
import { Pantalla } from '@/components/pantalla';
import { Superficie } from '@/components/superficie';
import { Tarjeta } from '@/components/tarjeta';
import { ThemedText } from '@/components/themed-text';
import { Calamar } from '@/components/vidas';
import { Radio, Spacing } from '@/constants/theme';
import { useConsulta } from '@/hooks/use-consulta';
import { useTheme } from '@/hooks/use-theme';
import { porcentajeAcierto } from '@/lib/estadisticas';
import { rutaFoto } from '@/lib/fotos';
import type { Grupo } from '@/lib/grupos';
import { useSesion } from '@/lib/sesion';
import { supabase } from '@/lib/supabase';

type SeccionClasificacionProps = { grupo: Grupo; fotos: Record<string, string> };

export function SeccionClasificacion({ grupo, fotos }: SeccionClasificacionProps) {
  const { sesion } = useSesion();
  const pedir = useCallback(
    () => supabase.rpc('clasificacion_grupo', { p_grupo_id: grupo.id }),
    [grupo.id]
  );
  const { datos: filas, error } = useConsulta(pedir, `clasificacion:${grupo.id}`);

  if (grupo.grupo_ediciones.length === 0) {
    return (
      <Pantalla>
        <Vacio
          titulo="Aún no hay clasificación"
          texto="Aparecerá cuando el grupo empiece su primer juego."
        />
      </Pantalla>
    );
  }

  return (
    <Pantalla>
      <MensajeError>{error}</MensajeError>
      {!filas && !error && <Cargando />}
      {filas && (
        <Tarjeta titulo="Clasificación del grupo">
          {filas.map((fila, i) => {
            // El primer puesto solo se destaca si ya ha ganado algo.
            const lider = i === 0 && fila.ganados > 0;
            const soyYo = fila.usuario_id === sesion?.user.id;
            return (
              <Fila key={fila.usuario_id} lider={lider} soyYo={soyYo}>
                <ThemedText
                  type="subtitle"
                  themeColor={lider ? 'text' : 'textSecondary'}
                  style={styles.puesto}>
                  {i + 1}
                </ThemedText>
                <ConFoto uri={fotos[rutaFoto('usuarios', fila.usuario_id)]} nombre={fila.nick}>
                  <ThemedText style={styles.nick}>
                    {fila.nick}
                    {soyYo && ' (tú)'}
                  </ThemedText>
                  <View style={styles.detalles}>
                    <ThemedText type="small" themeColor="textSecondary">
                      Acierto{'\u00a0'}
                      {porcentajeAcierto(fila.aciertos, fila.fallos)}
                    </ThemedText>
                    {(fila.vidas_gastadas ?? 0) > 0 && (
                      <Gastadas cuantas={fila.vidas_gastadas ?? 0} />
                    )}
                  </View>
                </ConFoto>
                <View style={styles.ganados}>
                  <ThemedText type="subtitle">{fila.ganados}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    de {fila.jugados}
                  </ThemedText>
                </View>
              </Fila>
            );
          })}
          <ThemedText type="small" themeColor="textSecondary">
            A la derecha, los juegos que ha ganado cada uno y los que ha jugado. Primero va quien ha
            ganado más y después quien tiene más aciertos.
          </ThemedText>
          {filas.some((fila) => (fila.vidas_gastadas ?? 0) > 0) && (
            <ThemedText type="small" themeColor="textSecondary">
              El calamar vacío cuenta las vidas gastadas.
            </ThemedText>
          )}
        </Tarjeta>
      )}
      {grupo.grupo_ediciones.some(({ estado }) => estado === 'terminada') && (
        <JuegosAnteriores grupoId={grupo.id} />
      )}
    </Pantalla>
  );
}

function Gastadas({ cuantas }: { cuantas: number }) {
  const { textSecondary: color } = useTheme();
  return (
    <View
      role="img"
      aria-label={cuantas === 1 ? '1 vida gastada' : `${cuantas} vidas gastadas`}
      style={styles.gastadas}>
      <Calamar color={color} lado={16} />
      <ThemedText aria-hidden type="small" themeColor="textSecondary">
        {cuantas}
      </ThemedText>
    </View>
  );
}

type FilaProps = PropsWithChildren<{ lider: boolean; soyYo: boolean }>;

/** El primer puesto va sobre el césped y el mío, sobre un verde suave. */
function Fila({ lider, soyYo, children }: FilaProps) {
  const theme = useTheme();
  return lider ? (
    <Superficie fondo="campo" style={[styles.fila, styles.destacada]}>
      {children}
    </Superficie>
  ) : (
    <View
      style={[styles.fila, soyYo && [styles.destacada, { backgroundColor: theme.primarySoft }]]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  // Hasta el borde de la tarjeta, para que los nombres sigan alineados.
  destacada: {
    marginHorizontal: -Spacing.two,
    padding: Spacing.two,
    borderRadius: Radio.medio,
  },
  puesto: { minWidth: 26, textAlign: 'center', fontVariant: ['tabular-nums'] },
  nick: { fontWeight: 700 },
  detalles: { flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.three },
  gastadas: { flexDirection: 'row', alignItems: 'center', gap: Spacing.half },
  ganados: { alignItems: 'flex-end' },
});
