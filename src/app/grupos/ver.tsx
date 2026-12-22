import { router, useLocalSearchParams } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import { useCallback, useState } from 'react';

import { Boton } from '@/components/boton';
import { ClasificacionGrupo } from '@/components/clasificacion-grupo';
import { ConFoto } from '@/components/con-foto';
import { EditarFoto } from '@/components/editar-foto';
import { Foto } from '@/components/foto';
import { Interruptor } from '@/components/interruptor';
import { MensajeError } from '@/components/mensaje-error';
import { Pantalla } from '@/components/pantalla';
import { Tarjeta } from '@/components/tarjeta';
import { ThemedText } from '@/components/themed-text';
import { useConsulta } from '@/hooks/use-consulta';
import { useFotos } from '@/hooks/use-fotos';
import { mensajeDeError } from '@/lib/errores';
import { quitarFoto, rutaFoto } from '@/lib/fotos';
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
  const [valeEmpate, setValeEmpate] = useState(false);
  const [empezando, setEmpezando] = useState(false);
  const [errorEmpezar, setErrorEmpezar] = useState<string | null>(null);

  const pedirGrupo = useCallback(
    () =>
      supabase
        .from('grupos')
        .select(
          'id, nombre, descripcion, codigo, max_participantes, miembros_grupo(usuario_id, rol, usuarios(nick)), grupo_ediciones(estado)'
        )
        .eq('id', id)
        .order('fecha_union', { referencedTable: 'miembros_grupo' }),
    [id]
  );
  const { datos, error } = useConsulta(pedirGrupo);
  const grupo = datos?.[0];
  const rutaGrupo = rutaFoto('grupos', id);
  const { fotos, recargar: recargarFotos } = useFotos(
    grupo ? [rutaGrupo, ...grupo.miembros_grupo.map((m) => rutaFoto('usuarios', m.usuario_id))] : []
  );

  const abrirJuego = () => router.push({ pathname: '/grupos/juego', params: { id } });

  async function empezar() {
    setErrorEmpezar(null);
    setEmpezando(true);
    const { error: fallo } = await supabase.rpc('empezar_edicion', {
      p_grupo_id: id,
      p_permite_empate: valeEmpate,
    });
    setEmpezando(false);
    if (fallo) {
      setErrorEmpezar(mensajeDeError(fallo));
      return;
    }
    abrirJuego();
  }

  async function salir() {
    if (!sesion) {
      return;
    }
    setSaliendo(true);
    // Al salir la última persona se borra el grupo, y después ya nadie podría borrar su imagen.
    if (grupo?.miembros_grupo.length === 1 && fotos[rutaGrupo]) {
      const falloFoto = await quitarFoto(rutaGrupo);
      if (falloFoto) {
        setSaliendo(false);
        setErrorSalir(falloFoto);
        return;
      }
    }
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
  if (!grupo) {
    return (
      <Pantalla>
        <ThemedText>Este grupo no existe o no formas parte de él.</ThemedText>
      </Pantalla>
    );
  }

  const enMarcha = grupo.grupo_ediciones.some((edicion) => edicion.estado === 'activa');
  const administro = grupo.miembros_grupo.some(
    (miembro) => miembro.usuario_id === sesion?.user.id && miembro.rol === 'admin'
  );

  return (
    <Pantalla>
      <ThemedText type="subtitle" role="heading" aria-level={1}>
        {grupo.nombre}
      </ThemedText>
      {administro ? (
        <EditarFoto
          ruta={rutaGrupo}
          uri={fotos[rutaGrupo]}
          nombre={grupo.nombre}
          que="imagen"
          onCambio={recargarFotos}
        />
      ) : (
        <Foto uri={fotos[rutaGrupo]} nombre={grupo.nombre} lado={96} />
      )}
      {grupo.descripcion !== '' && <ThemedText>{grupo.descripcion}</ThemedText>}
      {enMarcha ? (
        <Boton titulo="Ir al juego" onPress={abrirJuego} />
      ) : administro ? (
        <Tarjeta titulo="Empezar el juego">
          <ThemedText themeColor="textSecondary">
            Empieza en la próxima jornada de LaLiga. Quien entre en el grupo antes de que cierre esa
            jornada también jugará.
          </ThemedText>
          <Interruptor
            etiqueta="El empate también vale"
            ayuda={
              valeEmpate
                ? 'Se sigue si el equipo gana o empata.'
                : 'Solo se sigue si el equipo gana.'
            }
            value={valeEmpate}
            onValueChange={setValeEmpate}
          />
          <MensajeError>{errorEmpezar}</MensajeError>
          <Boton
            titulo={empezando ? 'Empezando…' : 'Empezar el juego'}
            disabled={empezando}
            onPress={empezar}
          />
        </Tarjeta>
      ) : (
        <ThemedText themeColor="textSecondary">
          El juego empezará cuando lo decida quien administra el grupo.
        </ThemedText>
      )}
      {!enMarcha && grupo.grupo_ediciones.length > 0 && (
        <Boton titulo="Ver el último juego" secundario onPress={abrirJuego} />
      )}
      {grupo.grupo_ediciones.length > 0 && <ClasificacionGrupo grupoId={grupo.id} fotos={fotos} />}
      <Boton
        titulo="Chat del grupo"
        secundario
        onPress={() => router.push({ pathname: '/grupos/chat', params: { id } })}
      />
      <Tarjeta titulo="Código para invitar">
        <ThemedText type="subtitle" selectable>
          {grupo.codigo}
        </ThemedText>
      </Tarjeta>
      <Tarjeta titulo={`Jugadores (${grupo.miembros_grupo.length} de ${grupo.max_participantes})`}>
        {grupo.miembros_grupo.map((miembro) => (
          <ConFoto
            key={miembro.usuario_id}
            uri={fotos[rutaFoto('usuarios', miembro.usuario_id)]}
            nombre={miembro.usuarios.nick}>
            <ThemedText>
              {miembro.usuarios.nick}
              {miembro.usuario_id === sesion?.user.id && ' (tú)'}
              {miembro.rol === 'admin' && ' · administra el grupo'}
            </ThemedText>
          </ConFoto>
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
