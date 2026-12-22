import { router, useLocalSearchParams } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import { useCallback, useState } from 'react';

import { Boton } from '@/components/boton';
import { MensajeError } from '@/components/mensaje-error';
import { Pantalla } from '@/components/pantalla';
import { Tarjeta } from '@/components/tarjeta';
import { ThemedText } from '@/components/themed-text';
import { useConsulta } from '@/hooks/use-consulta';
import { mensajeDeError } from '@/lib/errores';
import { useSesion } from '@/lib/sesion';
import { supabase } from '@/lib/supabase';

export function generateMetadata(): Metadata {
  return { title: 'Grupo | Última Ronda' };
}

export default function GrupoScreen() {
  const { id = '' } = useLocalSearchParams<{ id?: string }>();
  const { sesion } = useSesion();
  const [confirmando, setConfirmando] = useState(false);
  const [saliendo, setSaliendo] = useState(false);
  const [errorSalir, setErrorSalir] = useState<string | null>(null);

  const pedirGrupo = useCallback(
    () =>
      supabase
        .from('grupos')
        .select(
          'id, nombre, descripcion, codigo, max_participantes, miembros_grupo(usuario_id, rol, usuarios(nick))'
        )
        .eq('id', id)
        .order('fecha_union', { referencedTable: 'miembros_grupo' }),
    [id]
  );
  const { datos, error } = useConsulta(pedirGrupo);

  async function salir() {
    if (!sesion) {
      return;
    }
    setSaliendo(true);
    const { error: fallo } = await supabase
      .from('miembros_grupo')
      .delete()
      .eq('grupo_id', id)
      .eq('usuario_id', sesion.user.id);
    setSaliendo(false);
    if (fallo) {
      setErrorSalir(mensajeDeError(fallo));
      return;
    }
    router.dismissTo('/grupos');
  }

  if (error) {
    return (
      <Pantalla>
        <MensajeError>{error}</MensajeError>
      </Pantalla>
    );
  }
  if (!datos) {
    return (
      <Pantalla>
        <ThemedText themeColor="textSecondary">Cargando…</ThemedText>
      </Pantalla>
    );
  }
  const grupo = datos[0];
  if (!grupo) {
    return (
      <Pantalla>
        <ThemedText>Este grupo no existe o no formas parte de él.</ThemedText>
      </Pantalla>
    );
  }

  return (
    <Pantalla>
      <ThemedText type="subtitle" role="heading" aria-level={1}>
        {grupo.nombre}
      </ThemedText>
      {grupo.descripcion !== '' && <ThemedText>{grupo.descripcion}</ThemedText>}
      <Tarjeta titulo="Código para invitar">
        <ThemedText type="subtitle" selectable>
          {grupo.codigo}
        </ThemedText>
      </Tarjeta>
      <Tarjeta titulo={`Jugadores (${grupo.miembros_grupo.length} de ${grupo.max_participantes})`}>
        {grupo.miembros_grupo.map((miembro) => (
          <ThemedText key={miembro.usuario_id}>
            {miembro.usuarios.nick}
            {miembro.usuario_id === sesion?.user.id && ' (tú)'}
            {miembro.rol === 'admin' && ' · administra el grupo'}
          </ThemedText>
        ))}
      </Tarjeta>
      <MensajeError>{errorSalir}</MensajeError>
      {confirmando ? (
        <>
          <ThemedText>
            {grupo.miembros_grupo.length === 1
              ? 'Eres la única persona del grupo. Si sales, se borrará.'
              : '¿Seguro que quieres salir de este grupo?'}
          </ThemedText>
          <Boton titulo="Sí, salir" disabled={saliendo} onPress={salir} />
          <Boton titulo="Cancelar" secundario onPress={() => setConfirmando(false)} />
        </>
      ) : (
        <Boton titulo="Salir del grupo" secundario onPress={() => setConfirmando(true)} />
      )}
    </Pantalla>
  );
}
