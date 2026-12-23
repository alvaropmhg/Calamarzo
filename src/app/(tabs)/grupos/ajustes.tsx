import { router, useLocalSearchParams } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import { useCallback, useState } from 'react';

import { useAviso } from '@/components/aviso';
import { CamposGrupo } from '@/components/campos-grupo';
import { CamposJuego } from '@/components/campos-juego';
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
import { guardarFoto, rutaFoto, type CambioFoto } from '@/lib/fotos';
import { pedirGrupo, revisarGrupo, type DatosGrupo } from '@/lib/grupos';
import { useSesion } from '@/lib/sesion';
import { supabase } from '@/lib/supabase';

export function generateMetadata(): Metadata {
  return { title: 'Ajustes del grupo | Última Ronda' };
}

export default function AjustesGrupoScreen() {
  const { id = '' } = useLocalSearchParams<{ id?: string }>();
  const { sesion } = useSesion();
  const avisar = useAviso();
  const pedir = useCallback(() => pedirGrupo(id), [id]);
  const { datos: grupos, error: errorGrupo } = useConsulta(pedir, `grupo:${id}`);
  const ruta = rutaFoto('grupos', id);
  const { fotos } = useFotos([ruta]);
  // null mientras no se ha tocado, para que valga lo que llegue de la base de datos.
  const [nuevos, setNuevos] = useState<DatosGrupo | null>(null);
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

  const enJuego = grupo.grupo_ediciones.some((edicion) => edicion.estado === 'activa');
  const guardados: DatosGrupo = {
    nombre: grupo.nombre,
    descripcion: grupo.descripcion,
    maximo: String(grupo.max_participantes),
    publico: grupo.tipo === 'publico',
    liga: grupo.liga,
    vidas: grupo.vidas,
  };
  const datos = nuevos ?? guardados;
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
    if (datosCambiados) {
      const { error: fallo } = await supabase
        .from('grupos')
        .update({
          nombre: datos.nombre.trim(),
          descripcion: datos.descripcion.trim(),
          tipo: datos.publico ? 'publico' : 'privado',
          max_participantes: Number(datos.maximo),
          liga: datos.liga,
          vidas: datos.vidas,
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
      <Tarjeta titulo={enJuego ? 'Próximo juego' : 'El juego'}>
        {enJuego && (
          <ThemedText type="small" themeColor="textSecondary">
            El juego en marcha no cambia. Esto valdrá para el siguiente.
          </ThemedText>
        )}
        <CamposJuego datos={datos} onCambio={setNuevos} />
      </Tarjeta>
      <Guardar
        hayCambios={datosCambiados || foto !== null}
        guardando={guardando}
        error={error}
        onGuardar={guardar}
      />
      <EliminarGrupo id={id} nombre={grupo.nombre} />
    </Pantalla>
  );
}
