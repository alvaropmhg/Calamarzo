import { router, Stack, useLocalSearchParams } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import { useCallback } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Cargando, Vacio } from '@/components/estado';
import { Foto } from '@/components/foto';
import { Icono } from '@/components/icono';
import { MensajeError } from '@/components/mensaje-error';
import { Pantalla } from '@/components/pantalla';
import { SeccionChat } from '@/components/seccion-chat';
import { SeccionClasificacion } from '@/components/seccion-clasificacion';
import { SeccionGrupo } from '@/components/seccion-grupo';
import { SeccionJuego } from '@/components/seccion-juego';
import { Segmentos } from '@/components/segmentos';
import { ThemedText } from '@/components/themed-text';
import { Vidas } from '@/components/vidas';
import { Spacing } from '@/constants/theme';
import { useConsulta } from '@/hooks/use-consulta';
import { useFotos } from '@/hooks/use-fotos';
import { rutaFoto } from '@/lib/fotos';
import { misVidas, pedirGrupo } from '@/lib/grupos';
import { useSesion } from '@/lib/sesion';

export function generateMetadata(): Metadata {
  return { title: 'Grupo | Última Ronda' };
}

const SECCIONES = [
  { id: 'juego', titulo: 'Juego', icono: 'listo' },
  { id: 'clasificacion', titulo: 'Ranking', icono: 'trofeo' },
  { id: 'chat', titulo: 'Chat', icono: 'chat' },
  { id: 'grupo', titulo: 'Grupo', icono: 'grupos' },
] as const;

/** Lo que ocupan en la cabecera el botón de volver, el de ajustes y sus márgenes. */
const LADOS_CABECERA = 124;

type Seccion = (typeof SECCIONES)[number]['id'];

export default function GrupoScreen() {
  const { id = '', seccion } = useLocalSearchParams<{ id?: string; seccion?: string }>();
  const { sesion } = useSesion();
  const { width: ancho } = useWindowDimensions();
  const usuarioId = sesion?.user.id ?? '';
  const pedir = useCallback(() => pedirGrupo(id, usuarioId), [id, usuarioId]);
  const { datos: grupos, error, recargar } = useConsulta(pedir, `grupo:${id}`);
  const grupo = grupos?.[0];
  const rutaGrupo = rutaFoto('grupos', id);
  const { fotos } = useFotos(
    grupo ? [rutaGrupo, ...grupo.miembros_grupo.map((m) => rutaFoto('usuarios', m.usuario_id))] : []
  );

  if (!grupo) {
    return (
      <Pantalla>
        {error ? (
          <MensajeError>{error}</MensajeError>
        ) : grupos ? (
          <Vacio
            icono="grupos"
            titulo="No encontramos este grupo"
            texto="No existe o no formas parte de él."
          />
        ) : (
          <Cargando />
        )}
      </Pantalla>
    );
  }

  const administro = grupo.miembros_grupo.some(
    (miembro) => miembro.usuario_id === sesion?.user.id && miembro.rol === 'admin'
  );
  const vidas = misVidas(grupo.grupo_ediciones);
  // La sección va en la dirección, para no perderla al recargar la página.
  const actual: Seccion = SECCIONES.find((s) => s.id === seccion)?.id ?? 'juego';

  return (
    <View style={styles.pagina}>
      <Stack.Screen
        options={{
          title: grupo.nombre,
          headerTitle: () => (
            <View style={[styles.titulo, { maxWidth: ancho - LADOS_CABECERA }]}>
              <Foto uri={fotos[rutaGrupo]} nombre={grupo.nombre} />
              <View style={styles.nombreYVidas}>
                <ThemedText
                  type="heading"
                  role="heading"
                  aria-level={1}
                  themeColor="onInk"
                  numberOfLines={2}
                  style={styles.nombre}>
                  {grupo.nombre}
                </ThemedText>
                {vidas && <Vidas vidas={vidas} lado={15} sobreOscuro />}
              </View>
            </View>
          ),
          headerRight: administro
            ? () => (
                <Pressable
                  role="button"
                  aria-label="Ajustes del grupo"
                  hitSlop={Spacing.two}
                  style={styles.ajustes}
                  onPress={() => router.push({ pathname: '/grupos/ajustes', params: { id } })}>
                  <Icono nombre="ajustes" color="onInk" />
                </Pressable>
              )
            : undefined,
        }}
      />
      <Segmentos
        opciones={[...SECCIONES]}
        actual={actual}
        onCambiar={(nueva) => router.setParams({ seccion: nueva })}
      />
      {actual === 'juego' && (
        <SeccionJuego grupo={grupo} administro={administro} fotos={fotos} onCambio={recargar} />
      )}
      {actual === 'clasificacion' && <SeccionClasificacion grupo={grupo} fotos={fotos} />}
      {actual === 'chat' && <SeccionChat grupoId={id} administro={administro} />}
      {actual === 'grupo' && (
        <SeccionGrupo grupo={grupo} administro={administro} fotos={fotos} onCambio={recargar} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  pagina: { flex: 1 },
  titulo: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  // Con dos líneas cabe en la cabecera el nombre más largo en casi todos los móviles.
  nombre: { flexShrink: 1, fontSize: 20, lineHeight: 21 },
  nombreYVidas: {
    flexShrink: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: Spacing.two,
  },
  ajustes: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.two,
  },
});
