import { router } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import { useState } from 'react';

import { useAviso } from '@/components/aviso';
import { Boton } from '@/components/boton';
import { Campo } from '@/components/campo';
import { ConFoto } from '@/components/con-foto';
import { Cargando } from '@/components/estado';
import { MensajeError } from '@/components/mensaje-error';
import { Pantalla } from '@/components/pantalla';
import { Tarjeta } from '@/components/tarjeta';
import { ThemedText } from '@/components/themed-text';
import { useConsulta } from '@/hooks/use-consulta';
import { useFotos } from '@/hooks/use-fotos';
import { mensajeDeError } from '@/lib/errores';
import { rutaFoto } from '@/lib/fotos';
import { textoVidas } from '@/lib/grupos';
import { supabase } from '@/lib/supabase';

export function generateMetadata(): Metadata {
  return { title: 'Unirse a un grupo | Última Ronda' };
}

const pedirPublicos = () => supabase.rpc('grupos_publicos');

const porCodigo = (codigo: string) => supabase.rpc('unirse_con_codigo', { p_codigo: codigo });
const porId = (id: string) => supabase.rpc('unirse_a_grupo_publico', { p_grupo_id: id });

export default function UnirseScreen() {
  const avisar = useAviso();
  const { datos: publicos, error: errorPublicos } = useConsulta(pedirPublicos, 'publicos');
  const { fotos } = useFotos(publicos?.map((grupo) => rutaFoto('grupos', grupo.id)) ?? []);
  const [codigo, setCodigo] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function unirse(peticion: ReturnType<typeof porCodigo> | ReturnType<typeof porId>) {
    setError(null);
    setEnviando(true);
    const { data: id, error: fallo } = await peticion;
    setEnviando(false);
    if (fallo) {
      setError(mensajeDeError(fallo));
      return;
    }
    avisar('Ya estás en el grupo');
    router.replace({ pathname: '/grupos/ver', params: { id } });
  }

  const unirseConCodigo = () => unirse(porCodigo(codigo));

  return (
    <Pantalla>
      <Tarjeta titulo="Tengo un código">
        <Campo
          etiqueta="Código del grupo"
          ayuda="Son 8 letras y números. Te lo da alguien del grupo."
          value={codigo}
          onChangeText={setCodigo}
          autoCapitalize="characters"
          autoCorrect={false}
          onSubmitEditing={unirseConCodigo}
        />
        <Boton
          titulo="Unirse con código"
          disabled={enviando || !codigo.trim()}
          onPress={unirseConCodigo}
        />
      </Tarjeta>
      <MensajeError>{error}</MensajeError>
      <ThemedText role="heading" aria-level={2} type="section">
        Grupos públicos
      </ThemedText>
      <MensajeError>{errorPublicos}</MensajeError>
      {!publicos && !errorPublicos && <Cargando />}
      {publicos?.length === 0 && (
        <ThemedText themeColor="textSecondary">Ahora no hay grupos públicos.</ThemedText>
      )}
      {publicos?.map((grupo) => (
        <Tarjeta key={grupo.id} titulo={grupo.nombre}>
          {grupo.descripcion !== '' && <ThemedText>{grupo.descripcion}</ThemedText>}
          <ConFoto uri={fotos[rutaFoto('grupos', grupo.id)]} nombre={grupo.nombre}>
            <ThemedText themeColor="textSecondary">
              {grupo.num_miembros} de {grupo.max_participantes} jugadores
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {grupo.liga} · {grupo.vidas > 0 ? textoVidas(grupo.vidas) : 'Sin vidas'}
            </ThemedText>
          </ConFoto>
          <Boton
            titulo="Unirse"
            aria-label={`Unirse a ${grupo.nombre}`}
            tipo="secundario"
            disabled={enviando || grupo.num_miembros >= grupo.max_participantes}
            onPress={() => unirse(porId(grupo.id))}
          />
        </Tarjeta>
      ))}
    </Pantalla>
  );
}
