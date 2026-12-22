import { router } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import { useState } from 'react';

import { Boton } from '@/components/boton';
import { Campo } from '@/components/campo';
import { Interruptor } from '@/components/interruptor';
import { MensajeError } from '@/components/mensaje-error';
import { Pantalla } from '@/components/pantalla';
import { mensajeDeError } from '@/lib/errores';
import { supabase } from '@/lib/supabase';

export function generateMetadata(): Metadata {
  return { title: 'Crear grupo | Última Ronda' };
}

export default function NuevoGrupoScreen() {
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [maximo, setMaximo] = useState('20');
  const [publico, setPublico] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function crear() {
    const max = Number(maximo);
    // La base de datos aplica los mismos límites.
    if (nombre.trim().length < 3) {
      setError('El nombre debe tener al menos 3 letras.');
      return;
    }
    if (!Number.isInteger(max) || max < 2 || max > 500) {
      setError('El máximo de jugadores debe estar entre 2 y 500.');
      return;
    }
    setError(null);
    setEnviando(true);
    const { data: id, error: fallo } = await supabase.rpc('crear_grupo', {
      p_nombre: nombre,
      p_descripcion: descripcion,
      p_tipo: publico ? 'publico' : 'privado',
      p_max_participantes: max,
    });
    setEnviando(false);
    if (fallo) {
      setError(mensajeDeError(fallo));
      return;
    }
    router.replace({ pathname: '/grupos/ver', params: { id } });
  }

  return (
    <Pantalla>
      <Campo etiqueta="Nombre" value={nombre} onChangeText={setNombre} maxLength={50} />
      <Campo
        etiqueta="Descripción (opcional)"
        value={descripcion}
        onChangeText={setDescripcion}
        maxLength={300}
      />
      <Campo
        etiqueta="Máximo de jugadores"
        value={maximo}
        onChangeText={setMaximo}
        inputMode="numeric"
        maxLength={3}
      />
      <Interruptor
        etiqueta="Grupo público"
        ayuda={publico ? 'Cualquiera puede encontrarlo y unirse.' : 'Solo se entra con el código.'}
        value={publico}
        onValueChange={setPublico}
      />
      <MensajeError>{error}</MensajeError>
      <Boton titulo={enviando ? 'Creando…' : 'Crear grupo'} disabled={enviando} onPress={crear} />
    </Pantalla>
  );
}
