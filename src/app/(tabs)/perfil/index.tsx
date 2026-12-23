import { Link, router } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Boton } from '@/components/boton';
import { CabeceraOscura } from '@/components/cabecera-oscura';
import { Foto } from '@/components/foto';
import { Icono } from '@/components/icono';
import { Medalla } from '@/components/medalla';
import { MensajeError } from '@/components/mensaje-error';
import { Pantalla } from '@/components/pantalla';
import { PonerEnMovil } from '@/components/poner-en-movil';
import { ThemedText } from '@/components/themed-text';
import { Radio, Spacing } from '@/constants/theme';
import { useConsulta } from '@/hooks/use-consulta';
import { useFotos } from '@/hooks/use-fotos';
import { useTheme } from '@/hooks/use-theme';
import { mensajeDeError } from '@/lib/errores';
import { porcentajeAcierto } from '@/lib/estadisticas';
import { rutaFoto } from '@/lib/fotos';
import { pedirLogros } from '@/lib/logros';
import { pedirSiModero } from '@/lib/moderacion';
import { pedirPerfil } from '@/lib/perfil';
import { useSesion } from '@/lib/sesion';
import { supabase } from '@/lib/supabase';

export function generateMetadata(): Metadata {
  return { title: 'Mi perfil | Última Ronda' };
}

const pedirEstadisticas = () => supabase.rpc('mis_estadisticas').single();

export default function PerfilScreen() {
  const theme = useTheme();
  const { sesion } = useSesion();
  const usuarioId = sesion?.user.id ?? '';
  const pedir = useCallback(() => pedirPerfil(usuarioId), [usuarioId]);
  const { datos: perfil } = useConsulta(pedir, 'perfil');
  const ruta = rutaFoto('usuarios', usuarioId);
  const { fotos } = useFotos([ruta]);
  const { datos: totales, error } = useConsulta(pedirEstadisticas, 'estadisticas');
  const { datos: logros, error: errorLogros } = useConsulta(pedirLogros, 'logros');
  const { datos: modero } = useConsulta(pedirSiModero, 'modero');
  const [errorSalir, setErrorSalir] = useState<string | null>(null);

  async function cerrarSesion() {
    const { error: fallo } = await supabase.auth.signOut({ scope: 'local' });
    setErrorSalir(fallo ? mensajeDeError(fallo) : null);
  }

  return (
    <Pantalla>
      <CabeceraOscura>
        <View style={styles.persona}>
          <Foto uri={fotos[ruta]} nombre={perfil?.nick ?? ''} lado={72} />
          <View style={styles.nombre}>
            <ThemedText
              type={(perfil?.nick.length ?? 0) > 12 ? 'heading' : 'subtitle'}
              role="heading"
              aria-level={1}
              themeColor="onInk">
              {perfil?.nick ?? ' '}
            </ThemedText>
            <ThemedText type="small" themeColor="onInkSecondary">
              {sesion?.user.email}
            </ThemedText>
          </View>
        </View>
      </CabeceraOscura>

      <ThemedText type="heading" role="heading" aria-level={2}>
        Mis estadísticas
      </ThemedText>
      <MensajeError>{error}</MensajeError>
      <View style={styles.datos}>
        <Dato valor={totales?.jugados} texto="Juegos terminados" />
        <Dato valor={totales?.ganados} texto="Juegos ganados" />
        <Dato valor={totales?.aciertos} texto="Jornadas superadas" />
        <Dato
          valor={totales && porcentajeAcierto(totales.aciertos, totales.fallos)}
          texto="Porcentaje de acierto"
        />
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        Cuentan los juegos de los grupos en los que sigues.
      </ThemedText>

      <ThemedText type="heading" role="heading" aria-level={2}>
        Mis logros
      </ThemedText>
      <MensajeError>{errorLogros}</MensajeError>
      {logros && (
        <Link href="/perfil/logros" asChild>
          <Pressable
            style={StyleSheet.flatten([
              styles.logros,
              { backgroundColor: theme.backgroundElement, borderColor: theme.border },
            ])}>
            <View style={styles.resumen}>
              <View style={styles.medallas}>
                {logros.map(({ codigo, conseguido }) => (
                  <Medalla
                    key={codigo}
                    codigo={codigo}
                    conseguida={conseguido !== null}
                    lado={30}
                  />
                ))}
              </View>
              <ThemedText type="small" themeColor="textSecondary">
                {logros.filter((logro) => logro.conseguido).length} de {logros.length} conseguidos
              </ThemedText>
            </View>
            <Icono nombre="siguiente" lado={20} color="textSecondary" />
          </Pressable>
        </Link>
      )}

      {modero && modero.length > 0 && (
        <Boton
          titulo="Revisar denuncias"
          icono="bandera"
          tipo="secundario"
          onPress={() => router.push('/perfil/moderacion')}
        />
      )}
      <PonerEnMovil sitio="perfil" />
      <Boton
        titulo="Notificaciones"
        icono="campana"
        tipo="secundario"
        onPress={() => router.push('/perfil/notificaciones')}
      />
      <Boton
        titulo="Ajustes del perfil"
        icono="ajustes"
        tipo="secundario"
        onPress={() => router.push('/perfil/ajustes')}
      />
      <MensajeError>{errorSalir}</MensajeError>
      <Boton titulo="Cerrar sesión" icono="salir" tipo="secundario" onPress={cerrarSesion} />
    </Pantalla>
  );
}

function Dato({ valor, texto }: { valor?: number | string | null; texto: string }) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.dato,
        { backgroundColor: theme.backgroundElement, borderColor: theme.border },
      ]}>
      <ThemedText type="subtitle">{valor ?? '–'}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {texto}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  persona: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  nombre: { flex: 1 },
  logros: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Radio.grande,
    borderWidth: 1,
  },
  resumen: { flex: 1, gap: Spacing.two },
  medallas: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.one },
  datos: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  dato: {
    flexGrow: 1,
    flexBasis: 130,
    padding: Spacing.three,
    borderRadius: Radio.grande,
    borderWidth: 1,
  },
});
