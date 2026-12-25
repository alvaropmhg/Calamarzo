import { Link, router, type Href } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Boton } from '@/components/boton';
import { Cabezal } from '@/components/cabezal';
import { Cargando, Vacio } from '@/components/estado';
import { Icono, type NombreIcono } from '@/components/icono';
import { usePlaca } from '@/components/marco';
import { MensajeError } from '@/components/mensaje-error';
import { Pantalla } from '@/components/pantalla';
import { ThemedText } from '@/components/themed-text';
import { Radio, Spacing, type ThemeColor } from '@/constants/theme';
import { useConsulta } from '@/hooks/use-consulta';
import { useEstadoNotificaciones } from '@/hooks/use-notificaciones';
import { useTheme } from '@/hooks/use-theme';
import { pedirAvisos, useSinLeer, type Aviso } from '@/lib/avisos';
import { fechaCorta } from '@/lib/fechas';
import { useFormaDeInstalar } from '@/lib/pantalla-inicio';
import { supabase } from '@/lib/supabase';

export function generateMetadata(): Metadata {
  return { title: 'Avisos | Última Ronda' };
}

type Dibujo = { icono: NombreIcono; color: ThemeColor; fondo: ThemeColor };

const NORMAL: Dibujo = { icono: 'campana', color: 'accent', fondo: 'primarySoft' };

const DIBUJOS: Record<string, Dibujo> = {
  empieza: NORMAL,
  plazo: { icono: 'reloj', color: 'gold', fondo: 'goldSoft' },
  superada: { icono: 'listo', color: 'accent', fondo: 'primarySoft' },
  caida: { icono: 'corazon', color: 'error', fondo: 'errorSoft' },
  fuera: { icono: 'cerrar', color: 'error', fondo: 'errorSoft' },
  ganador: { icono: 'trofeo', color: 'gold', fondo: 'goldSoft' },
  denuncia: { icono: 'bandera', color: 'error', fondo: 'errorSoft' },
  revisada: { icono: 'bandera', color: 'accent', fondo: 'primarySoft' },
  vidas: { icono: 'corazon', color: 'accent', fondo: 'primarySoft' },
  empate: NORMAL,
  logro: { icono: 'medalla', color: 'gold', fondo: 'goldSoft' },
};

const cabezal = <Cabezal titulo="Avisos" sinBarra />;

export default function AvisosScreen() {
  const { datos: avisos, error } = useConsulta(pedirAvisos, 'avisos');
  const { contar } = useSinLeer();
  const { estado } = useEstadoNotificaciones();
  const forma = useFormaDeInstalar();
  const sinActivar = estado === 'apagadas' || (estado === 'imposible' && forma === 'iphone');

  // Se dan por leídos al verlos. En pantalla siguen marcados como nuevos hasta la próxima visita.
  useEffect(() => {
    const nuevos = avisos?.filter((aviso) => !aviso.leido).map((aviso) => aviso.id) ?? [];
    if (nuevos.length > 0) {
      supabase.from('avisos').update({ leido: true }).in('id', nuevos).then(contar);
    }
  }, [avisos, contar]);

  return (
    <Pantalla cabezal={cabezal}>
      {sinActivar && (
        <Boton
          titulo="Recíbelos en tu móvil"
          icono="campana"
          tipo="secundario"
          onPress={() => router.push('/perfil/notificaciones', { withAnchor: true })}
        />
      )}
      <MensajeError>{error}</MensajeError>
      {!avisos && !error && <Cargando />}
      {avisos?.length === 0 && (
        <Vacio
          sinDibujo
          titulo="No tienes avisos"
          texto="Aquí verás cuándo toca elegir equipo, si sigues en juego y los logros que consigas."
        />
      )}
      {avisos?.map((aviso) => (
        <FilaAviso key={aviso.id} aviso={aviso} />
      ))}
    </Pantalla>
  );
}

function destinoDe({ tipo, grupo_id: id, jornada }: Aviso): Href {
  if (tipo === 'denuncia') {
    return '/perfil/moderacion';
  }
  if (tipo === 'revisada') {
    return '/normas';
  }
  if (!id) {
    return '/perfil/logros';
  }
  return jornada
    ? { pathname: '/grupos/jornada', params: { id, jornada: String(jornada) } }
    : { pathname: '/grupos/ver', params: { id } };
}

function FilaAviso({ aviso }: { aviso: Aviso }) {
  const theme = useTheme();
  const placa = usePlaca();
  const { icono, color, fondo } = DIBUJOS[aviso.tipo] ?? NORMAL;
  const destino = destinoDe(aviso);
  return (
    <Link href={destino} withAnchor asChild>
      <Pressable
        style={StyleSheet.flatten([
          placa,
          styles.aviso,
          !aviso.leido && { backgroundColor: theme.primarySoft },
        ])}>
        <View style={[styles.icono, { backgroundColor: aviso.leido ? theme[fondo] : theme.backgroundElement }]}>
          <Icono nombre={icono} color={color} />
        </View>
        <View style={styles.textos}>
          <ThemedText style={!aviso.leido && styles.nuevo}>{aviso.mensaje}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {!aviso.leido && 'Nuevo · '}
            {fechaCorta(aviso.created_at)}
          </ThemedText>
        </View>
        <Icono nombre="siguiente" lado={20} color="textSecondary" />
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  aviso: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
  },
  icono: {
    width: 44,
    height: 44,
    borderRadius: Radio.medio,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textos: { flex: 1, gap: Spacing.half },
  nuevo: { fontWeight: 600 },
});
