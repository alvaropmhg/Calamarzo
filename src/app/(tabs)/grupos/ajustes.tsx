import { router, useLocalSearchParams } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import { useCallback, useState } from 'react';

import { useAviso } from '@/components/aviso';
import { CamposGrupo } from '@/components/campos-grupo';
import { CampoEmpate, CampoLiga, CamposJuego, CampoVidas } from '@/components/campos-juego';
import { ElegirFoto } from '@/components/elegir-foto';
import { EliminarGrupo } from '@/components/eliminar-grupo';
import { Cargando } from '@/components/estado';
import { Guardar } from '@/components/guardar';
import { MensajeError } from '@/components/mensaje-error';
import { Pantalla } from '@/components/pantalla';
import { Tarjeta } from '@/components/tarjeta';
import { ThemedText } from '@/components/themed-text';
import { useConsulta } from '@/hooks/use-consulta';
import { useFotos } from '@/hooks/use-fotos';
import { mensajeDeError } from '@/lib/errores';
import { fechaYHora } from '@/lib/fechas';
import { guardarFoto, rutaFoto, type CambioFoto } from '@/lib/fotos';
import { juegoEnMarcha, pedirGrupo, revisarGrupo, type DatosGrupo } from '@/lib/grupos';
import { useSesion } from '@/lib/sesion';
import { supabase } from '@/lib/supabase';

export function generateMetadata(): Metadata {
  return { title: 'Ajustes del grupo | Última Ronda' };
}

export default function AjustesGrupoScreen() {
  const { id = '' } = useLocalSearchParams<{ id?: string }>();
  const { sesion } = useSesion();
  const avisar = useAviso();
  const usuarioId = sesion?.user.id ?? '';
  const pedir = useCallback(() => pedirGrupo(id, usuarioId), [id, usuarioId]);
  const { datos: grupos, error: errorGrupo } = useConsulta(pedir, `grupo:${id}`);
  const ruta = rutaFoto('grupos', id);
  const { fotos } = useFotos([ruta]);
  // null mientras no se ha tocado, para que valga lo que llegue de la base de datos.
  const [nuevos, setNuevos] = useState<DatosGrupo | null>(null);
  const [nuevoEmpate, setNuevoEmpate] = useState<boolean | null>(null);
  const [foto, setFoto] = useState<CambioFoto>(null);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!grupos) {
    return (
      <Pantalla estrecha>
        {errorGrupo ? <MensajeError>{errorGrupo}</MensajeError> : <Cargando />}
      </Pantalla>
    );
  }
  const grupo = grupos[0];
  const administro = grupo?.miembros_grupo.some(
    (miembro) => miembro.usuario_id === sesion?.user.id && miembro.rol === 'admin'
  );
  if (!administro) {
    return (
      <Pantalla estrecha>
        <MensajeError>Solo quien administra el grupo puede cambiar sus ajustes.</MensajeError>
      </Pantalla>
    );
  }

  const juego = juegoEnMarcha(grupo);
  const guardados: DatosGrupo = {
    nombre: grupo.nombre,
    descripcion: grupo.descripcion,
    maximo: String(grupo.max_participantes),
    publico: grupo.tipo === 'publico',
    liga: grupo.liga,
    // Mientras se puedan cambiar, las del juego en marcha.
    vidas: juego?.plazoReglas ? juego.vidas : grupo.vidas,
  };
  const datos = nuevos ?? guardados;
  const valeEmpate = nuevoEmpate ?? juego?.permite_empate ?? false;
  const cambiaEmpate = juego !== null && valeEmpate !== juego.permite_empate;
  const datosCambiados =
    datos.nombre.trim() !== guardados.nombre ||
    datos.descripcion.trim() !== guardados.descripcion ||
    datos.maximo !== guardados.maximo ||
    datos.publico !== guardados.publico ||
    datos.liga !== guardados.liga ||
    datos.vidas !== guardados.vidas;

  async function guardar() {
    const problema = revisarGrupo(datos);
    setError(problema);
    if (problema) {
      return;
    }
    setGuardando(true);
    const cambianVidas = datos.vidas !== guardados.vidas;
    // Las reglas van primero: si el plazo se acaba de cerrar, no se guarda nada.
    if (cambianVidas && juego?.plazoReglas) {
      const { error: fallo } = await supabase.rpc('cambiar_vidas', {
        p_edicion_id: juego.id,
        p_vidas: datos.vidas,
      });
      if (fallo) {
        setGuardando(false);
        setError(mensajeDeError(fallo));
        return;
      }
    }
    if (cambiaEmpate) {
      const { error: fallo } = await supabase.rpc('cambiar_empate', {
        p_edicion_id: juego.id,
        p_permite_empate: valeEmpate,
      });
      if (fallo) {
        setGuardando(false);
        setError(mensajeDeError(fallo));
        return;
      }
    }
    if (datosCambiados) {
      const { error: fallo } = await supabase
        .from('grupos')
        .update({
          nombre: datos.nombre.trim(),
          descripcion: datos.descripcion.trim(),
          tipo: datos.publico ? 'publico' : 'privado',
          max_participantes: Number(datos.maximo),
          liga: datos.liga,
          ...(cambianVidas && { vidas: datos.vidas }),
        })
        .eq('id', id);
      if (fallo) {
        setGuardando(false);
        setError(mensajeDeError(fallo));
        return;
      }
    }
    const falloFoto = await guardarFoto(ruta, foto);
    setGuardando(false);
    if (falloFoto) {
      setError(falloFoto);
      return;
    }
    avisar('Cambios guardados');
    router.dismissTo({ pathname: '/grupos/ver', params: { id } });
  }

  return (
    <Pantalla estrecha>
      <Tarjeta titulo="Foto del grupo">
        <ElegirFoto nombre={datos.nombre} uri={fotos[ruta]} cambio={foto} onCambio={setFoto} />
      </Tarjeta>
      <Tarjeta titulo="Datos del grupo">
        <CamposGrupo datos={datos} onCambio={setNuevos} />
      </Tarjeta>
      {juego?.plazoReglas ? (
        <>
          <Tarjeta titulo="Reglas de este juego">
            <ThemedText type="small" themeColor="textSecondary">
              Puedes cambiarlas hasta el {fechaYHora(juego.plazoReglas)}, cuando cierra la primera
              jornada. Avisaremos a los jugadores. Las vidas también quedarán puestas para el próximo
              juego.
            </ThemedText>
            <CampoEmpate vale={valeEmpate} onCambio={setNuevoEmpate} />
            <CampoVidas datos={datos} onCambio={setNuevos} />
          </Tarjeta>
          <Tarjeta titulo="Liga del próximo juego">
            <ThemedText type="small" themeColor="textSecondary">
              La liga del juego en marcha no cambia.
            </ThemedText>
            <CampoLiga datos={datos} onCambio={setNuevos} />
          </Tarjeta>
        </>
      ) : (
        <Tarjeta titulo={juego ? 'Próximo juego' : 'El juego'}>
          {juego && (
            <ThemedText type="small" themeColor="textSecondary">
              La primera jornada ya ha cerrado, así que el juego en marcha no cambia. Esto valdrá
              para el siguiente. Si vale el empate se elige al empezarlo.
            </ThemedText>
          )}
          <CamposJuego datos={datos} onCambio={setNuevos} />
        </Tarjeta>
      )}
      <Guardar
        hayCambios={datosCambiados || cambiaEmpate || foto !== null}
        guardando={guardando}
        error={error}
        onGuardar={guardar}
      />
      <EliminarGrupo id={id} nombre={grupo.nombre} />
    </Pantalla>
  );
}
