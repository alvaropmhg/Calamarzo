import { router, useLocalSearchParams } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAviso } from '@/components/aviso';
import { Boton } from '@/components/boton';
import { CabeceraOscura } from '@/components/cabecera-oscura';
import { Cargando, Vacio } from '@/components/estado';
import { MensajeError } from '@/components/mensaje-error';
import { Pantalla } from '@/components/pantalla';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useConsulta } from '@/hooks/use-consulta';
import { mensajeDeError } from '@/lib/errores';
import { textoVidas } from '@/lib/grupos';
import { invitacionPendiente, pedirInvitacion } from '@/lib/invitacion';
import { useSesion } from '@/lib/sesion';
import { supabase } from '@/lib/supabase';

export function generateMetadata(): Metadata {
  return {
    title: 'Te han invitado a un grupo | Última Ronda',
    description: 'Elige un equipo cada jornada y aguanta hasta el final.',
  };
}

const irAlGrupo = (id: string) =>
  router.replace({ pathname: '/grupos/ver', params: { id } }, { withAnchor: true });

/** Se abre con el enlace que se comparte desde un grupo, también sin haber entrado. */
export default function InvitacionScreen() {
  const { codigo = '' } = useLocalSearchParams<{ codigo?: string }>();
  const { cargando, sesion } = useSesion();
  const avisar = useAviso();
  const pedir = useCallback(() => pedirInvitacion(codigo), [codigo]);
  const { datos, error: errorGrupo } = useConsulta(pedir, `invitacion:${codigo}`, {
    sinSesion: true,
  });
  const [uniendo, setUniendo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const grupo = datos?.[0];
  const existe = grupo !== undefined;

  useEffect(() => {
    if (cargando || !existe) {
      return;
    }
    if (sesion) {
      invitacionPendiente.borrar();
    } else {
      invitacionPendiente.guardar(codigo);
    }
  }, [cargando, existe, sesion, codigo]);

  async function unirme() {
    setError(null);
    setUniendo(true);
    const { data: id, error: fallo } = await supabase.rpc('unirse_con_codigo', {
      p_codigo: codigo,
    });
    setUniendo(false);
    if (fallo) {
      setError(mensajeDeError(fallo));
      return;
    }
    avisar('Ya estás en el grupo');
    irAlGrupo(id);
  }

  if (!datos || cargando) {
    return (
      <Pantalla estrecha>
        {errorGrupo ? <MensajeError>{errorGrupo}</MensajeError> : <Cargando />}
      </Pantalla>
    );
  }
  if (!grupo) {
    return (
      <Pantalla estrecha>
        <Vacio
          icono="grupos"
          titulo="Esta invitación no vale"
          texto="El enlace no está completo o el grupo ya no existe. Pide otro a quien te lo envió."
        />
        <Boton titulo="Ir al inicio" tipo="secundario" onPress={() => router.replace('/')} />
      </Pantalla>
    );
  }

  const completo = grupo.num_miembros >= grupo.max_participantes;

  return (
    <Pantalla estrecha>
      <CabeceraOscura>
        <ThemedText type="small" themeColor="primary" style={styles.sobre}>
          Te han invitado a
        </ThemedText>
        <ThemedText type="subtitle" role="heading" aria-level={1} themeColor="onInk">
          {grupo.nombre}
        </ThemedText>
        {grupo.descripcion !== '' && (
          <ThemedText themeColor="onInk">{grupo.descripcion}</ThemedText>
        )}
        <ThemedText themeColor="onInkSecondary">
          {grupo.liga} · {grupo.vidas > 0 ? textoVidas(grupo.vidas) : 'Sin vidas'} ·{' '}
          {grupo.num_miembros} de {grupo.max_participantes} jugadores
        </ThemedText>
      </CabeceraOscura>
      <MensajeError>{error}</MensajeError>
      {grupo.soy_miembro ? (
        <>
          <ThemedText>Ya estás en este grupo.</ThemedText>
          <Boton titulo="Ver el grupo" onPress={() => irAlGrupo(grupo.id)} />
        </>
      ) : completo ? (
        <ThemedText>El grupo está completo, así que ahora no puedes unirte.</ThemedText>
      ) : sesion ? (
        <Boton titulo="Unirme al grupo" cargando={uniendo} onPress={unirme} />
      ) : (
        <View style={styles.botones}>
          <ThemedText themeColor="textSecondary">
            Para unirte necesitas una cuenta. Después volverás a esta invitación.
          </ThemedText>
          <Boton titulo="Crear cuenta" onPress={() => router.push('/registro')} />
          <Boton
            titulo="Ya tengo cuenta"
            tipo="secundario"
            onPress={() => router.push('/entrar')}
          />
        </View>
      )}
      {!grupo.soy_miembro && (sesion || completo) && (
        <Boton titulo="Ir al inicio" tipo="secundario" onPress={() => router.replace('/')} />
      )}
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  sobre: { fontWeight: 600 },
  botones: { gap: Spacing.two },
});
