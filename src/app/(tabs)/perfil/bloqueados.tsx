import type { Metadata } from 'expo-router/server';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAviso } from '@/components/aviso';
import { Boton } from '@/components/boton';
import { Cargando, Vacio } from '@/components/estado';
import { MensajeError } from '@/components/mensaje-error';
import { Pantalla } from '@/components/pantalla';
import { Tarjeta } from '@/components/tarjeta';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useConsulta } from '@/hooks/use-consulta';
import { mensajeDeError } from '@/lib/errores';
import { supabase } from '@/lib/supabase';

export function generateMetadata(): Metadata {
  return { title: 'Personas bloqueadas | Última Ronda' };
}

const pedirBloqueados = () =>
  supabase.from('bloqueos').select('bloqueado_id, nick').order('created_at');

export default function BloqueadosScreen() {
  const avisar = useAviso();
  const { datos: bloqueados, error, recargar } = useConsulta(pedirBloqueados, 'bloqueados');
  const [errorQuitar, setErrorQuitar] = useState<string | null>(null);

  async function desbloquear(usuarioId: string, nick: string) {
    const { error: fallo } = await supabase.from('bloqueos').delete().eq('bloqueado_id', usuarioId);
    setErrorQuitar(fallo && mensajeDeError(fallo));
    if (!fallo) {
      avisar(`Has desbloqueado a ${nick}`);
    }
    recargar();
  }

  return (
    <Pantalla estrecha>
      <MensajeError>{errorQuitar ?? error}</MensajeError>
      {!bloqueados && !error && <Cargando />}
      {bloqueados?.length === 0 && (
        <Vacio
          icono="grupos"
          titulo="No has bloqueado a nadie"
          texto="Puedes hacerlo desde el chat, en «Más», debajo de un mensaje."
        />
      )}
      {bloqueados && bloqueados.length > 0 && (
        <Tarjeta>
          {bloqueados.map(({ bloqueado_id: usuarioId, nick }) => (
            <View key={usuarioId} style={styles.fila}>
              <ThemedText style={styles.nick}>{nick}</ThemedText>
              <Boton
                titulo="Desbloquear"
                aria-label={`Desbloquear a ${nick}`}
                tipo="secundario"
                onPress={() => desbloquear(usuarioId, nick)}
              />
            </View>
          ))}
        </Tarjeta>
      )}
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  nick: { flex: 1, minWidth: 0 },
});
