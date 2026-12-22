import { router } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import { useState } from 'react';

import { Boton } from '@/components/boton';
import { Campo } from '@/components/campo';
import { ConFoto } from '@/components/con-foto';
import { MensajeError } from '@/components/mensaje-error';
import { Pantalla } from '@/components/pantalla';
import { Tarjeta } from '@/components/tarjeta';
import { ThemedText } from '@/components/themed-text';
import { useConsulta } from '@/hooks/use-consulta';
import { useFotos } from '@/hooks/use-fotos';
import { mensajeDeError } from '@/lib/errores';
import { rutaFoto } from '@/lib/fotos';
import { supabase } from '@/lib/supabase';

export function generateMetadata(): Metadata {
  return { title: 'Unirse a un grupo | Última Ronda' };
}

const pedirPublicos = () => supabase.rpc('grupos_publicos');

const porCodigo = (codigo: string) => supabase.rpc('unirse_con_codigo', { p_codigo: codigo });
const porId = (id: string) => supabase.rpc('unirse_a_grupo_publico', { p_grupo_id: id });

export default function UnirseScreen() {
  const { datos: publicos, error: errorPublicos } = useConsulta(pedirPublicos);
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
    router.replace({ pathname: '/grupos/ver', params: { id } });
  }

  const unirseConCodigo = () => unirse(porCodigo(codigo));

  return (
    <Pantalla>
      <Campo
        etiqueta="Código del grupo"
        value={codigo}
        onChangeText={setCodigo}
        autoCapitalize="characters"
        autoCorrect={false}
        onSubmitEditing={unirseConCodigo}
      />
      <MensajeError>{error}</MensajeError>
      <Boton
        titulo="Unirse con código"
        disabled={enviando || !codigo.trim()}
        onPress={unirseConCodigo}
      />
      <ThemedText role="heading" aria-level={2} type="subtitle">
        Grupos públicos
      </ThemedText>
      <MensajeError>{errorPublicos}</MensajeError>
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
          </ConFoto>
          <Boton
            titulo="Unirse"
            aria-label={`Unirse a ${grupo.nombre}`}
            secundario
            disabled={enviando || grupo.num_miembros >= grupo.max_participantes}
            onPress={() => unirse(porId(grupo.id))}
          />
        </Tarjeta>
      ))}
    </Pantalla>
  );
}
