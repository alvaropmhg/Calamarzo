import { Link, router } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import { Pressable, StyleSheet, View } from 'react-native';

import { Boton } from '@/components/boton';
import { Cargando, Vacio } from '@/components/estado';
import { Etiqueta } from '@/components/etiqueta';
import { Foto } from '@/components/foto';
import { Icono } from '@/components/icono';
import { MensajeError } from '@/components/mensaje-error';
import { Pantalla } from '@/components/pantalla';
import { PonerEnMovil } from '@/components/poner-en-movil';
import { ThemedText } from '@/components/themed-text';
import { Radio, Spacing } from '@/constants/theme';
import { useConsulta } from '@/hooks/use-consulta';
import { useFotos } from '@/hooks/use-fotos';
import { useTheme } from '@/hooks/use-theme';
import { rutaFoto } from '@/lib/fotos';
import { supabase } from '@/lib/supabase';

export function generateMetadata(): Metadata {
  return { title: 'Mis grupos | Última Ronda' };
}

const pedirMisGrupos = () =>
  supabase
    .from('grupos')
    .select('id, nombre, max_participantes, miembros_grupo(count), grupo_ediciones(estado)')
    .order('created_at', { ascending: false });

export default function MisGruposScreen() {
  const theme = useTheme();
  const { datos: grupos, error } = useConsulta(pedirMisGrupos, 'mis-grupos');
  const { fotos } = useFotos(grupos?.map((grupo) => rutaFoto('grupos', grupo.id)) ?? []);

  return (
    <Pantalla>
      <MensajeError>{error}</MensajeError>
      {!grupos && !error && <Cargando />}
      {grupos?.length === 0 && (
        <Vacio
          icono="grupos"
          titulo="Todavía no estás en ningún grupo"
          texto="Crea uno para jugar con tus amigos o entra en el suyo con un código."
        />
      )}
      {grupos?.map((grupo) => (
        <Link key={grupo.id} href={{ pathname: '/grupos/ver', params: { id: grupo.id } }} asChild>
          <Pressable
            style={StyleSheet.flatten([
              styles.grupo,
              { backgroundColor: theme.backgroundElement, borderColor: theme.border },
            ])}>
            <Foto uri={fotos[rutaFoto('grupos', grupo.id)]} nombre={grupo.nombre} lado={52} />
            <View style={styles.textos}>
              <ThemedText type="heading" role="heading" aria-level={2} style={styles.nombre}>
                {grupo.nombre}
              </ThemedText>
              <View style={styles.detalles}>
                <ThemedText type="small" themeColor="textSecondary">
                  {grupo.miembros_grupo[0].count} de {grupo.max_participantes} jugadores
                </ThemedText>
                {grupo.grupo_ediciones.some((edicion) => edicion.estado === 'activa') && (
                  <Etiqueta tono="bien">En juego</Etiqueta>
                )}
              </View>
            </View>
            <Icono nombre="siguiente" lado={20} color="textSecondary" />
          </Pressable>
        </Link>
      ))}
      <View style={styles.acciones}>
        <View style={styles.accion}>
          <Boton titulo="Crear grupo" icono="mas" onPress={() => router.push('/grupos/nuevo')} />
        </View>
        <View style={styles.accion}>
          <Boton
            titulo="Unirse a un grupo"
            icono="entrar"
            tipo="secundario"
            onPress={() => router.push('/grupos/unirse')}
          />
        </View>
      </View>
      <PonerEnMovil sitio="grupos" />
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  grupo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Radio.grande,
    borderWidth: 1,
  },
  textos: { flex: 1, gap: Spacing.one },
  nombre: { lineHeight: 24 },
  detalles: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: Spacing.two,
    rowGap: Spacing.one,
  },
  acciones: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  accion: { flexGrow: 1, flexBasis: 200 },
});
