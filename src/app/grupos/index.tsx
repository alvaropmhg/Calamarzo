import { Link, router } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import { useState } from 'react';
import { Pressable } from 'react-native';

import { Boton } from '@/components/boton';
import { MensajeError } from '@/components/mensaje-error';
import { Pantalla } from '@/components/pantalla';
import { Tarjeta } from '@/components/tarjeta';
import { ThemedText } from '@/components/themed-text';
import { useConsulta } from '@/hooks/use-consulta';
import { mensajeDeError } from '@/lib/errores';
import { supabase } from '@/lib/supabase';

export function generateMetadata(): Metadata {
  return { title: 'Mis grupos | Última Ronda' };
}

const pedirMisGrupos = () =>
  supabase
    .from('grupos')
    .select('id, nombre, max_participantes, miembros_grupo(count)')
    .order('created_at', { ascending: false });

export default function MisGruposScreen() {
  const { datos: grupos, error } = useConsulta(pedirMisGrupos);
  const [errorSalir, setErrorSalir] = useState<string | null>(null);

  async function cerrarSesion() {
    const { error: fallo } = await supabase.auth.signOut({ scope: 'local' });
    setErrorSalir(fallo ? mensajeDeError(fallo) : null);
  }

  return (
    <Pantalla>
      <Boton titulo="Crear grupo" onPress={() => router.push('/grupos/nuevo')} />
      <Boton titulo="Unirse a un grupo" secundario onPress={() => router.push('/grupos/unirse')} />
      <MensajeError>{error}</MensajeError>
      {!grupos && !error && <ThemedText themeColor="textSecondary">Cargando…</ThemedText>}
      {grupos?.length === 0 && (
        <ThemedText themeColor="textSecondary">
          Todavía no estás en ningún grupo. Crea uno o únete con un código.
        </ThemedText>
      )}
      {grupos?.map((grupo) => (
        <Link key={grupo.id} href={{ pathname: '/grupos/ver', params: { id: grupo.id } }} asChild>
          <Pressable>
            <Tarjeta titulo={grupo.nombre}>
              <ThemedText themeColor="textSecondary">
                {grupo.miembros_grupo[0].count} de {grupo.max_participantes} jugadores
              </ThemedText>
            </Tarjeta>
          </Pressable>
        </Link>
      ))}
      <MensajeError>{errorSalir}</MensajeError>
      <Boton titulo="Cerrar sesión" secundario onPress={cerrarSesion} />
    </Pantalla>
  );
}
