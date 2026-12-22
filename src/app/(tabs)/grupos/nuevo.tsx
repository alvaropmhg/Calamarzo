import { router } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import { useState } from 'react';

import { useAviso } from '@/components/aviso';
import { Boton } from '@/components/boton';
import { CamposGrupo } from '@/components/campos-grupo';
import { CamposJuego } from '@/components/campos-juego';
import { MensajeError } from '@/components/mensaje-error';
import { Pantalla } from '@/components/pantalla';
import { Tarjeta } from '@/components/tarjeta';
import { mensajeDeError } from '@/lib/errores';
import { revisarGrupo, type DatosGrupo } from '@/lib/grupos';
import { supabase } from '@/lib/supabase';

export function generateMetadata(): Metadata {
  return { title: 'Crear grupo | Última Ronda' };
}

export default function NuevoGrupoScreen() {
  const avisar = useAviso();
  const [datos, setDatos] = useState<DatosGrupo>({
    nombre: '',
    descripcion: '',
    maximo: '20',
    publico: false,
    liga: 'PD',
    vidas: 1,
  });
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function crear() {
    const problema = revisarGrupo(datos);
    setError(problema);
    if (problema) {
      return;
    }
    setEnviando(true);
    const { data: id, error: fallo } = await supabase.rpc('crear_grupo', {
      p_nombre: datos.nombre,
      p_descripcion: datos.descripcion,
      p_tipo: datos.publico ? 'publico' : 'privado',
      p_max_participantes: Number(datos.maximo),
      p_liga: datos.liga,
      p_vidas: datos.vidas,
    });
    setEnviando(false);
    if (fallo) {
      setError(mensajeDeError(fallo));
      return;
    }
    avisar('Grupo creado');
    router.replace({ pathname: '/grupos/ver', params: { id } });
  }

  return (
    <Pantalla estrecha>
      <Tarjeta titulo="El grupo">
        <CamposGrupo datos={datos} onCambio={setDatos} />
      </Tarjeta>
      <Tarjeta titulo="El juego">
        <CamposJuego datos={datos} onCambio={setDatos} />
      </Tarjeta>
      <MensajeError>{error}</MensajeError>
      <Boton titulo={enviando ? 'Creando…' : 'Crear grupo'} cargando={enviando} onPress={crear} />
    </Pantalla>
  );
}
