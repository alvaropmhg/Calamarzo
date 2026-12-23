import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAviso } from '@/components/aviso';
import { Boton } from '@/components/boton';
import { Icono } from '@/components/icono';
import { Tarjeta } from '@/components/tarjeta';
import { ThemedText } from '@/components/themed-text';
import { Radio, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { activar } from '@/lib/notificaciones';
import { useSesion } from '@/lib/sesion';

type ActivarNotificacionesProps = { onCerrar: () => void; onCambio: () => void };

/** Invitación a encender las notificaciones con un toque. */
export function ActivarNotificaciones({ onCerrar, onCambio }: ActivarNotificacionesProps) {
  const theme = useTheme();
  const avisar = useAviso();
  const { sesion } = useSesion();
  const [activando, setActivando] = useState(false);

  async function encender() {
    setActivando(true);
    const fallo = await activar(sesion?.user.id ?? '').catch(
      () => 'Algo ha fallado. Prueba otra vez.'
    );
    setActivando(false);
    avisar(fallo ?? 'Notificaciones activadas');
    onCambio();
  }

  return (
    <Tarjeta>
      <View style={styles.fila}>
        <View style={[styles.icono, { backgroundColor: theme.primarySoft }]}>
          <Icono nombre="campana" color="accent" />
        </View>
        <ThemedText type="heading" role="heading" aria-level={2} style={styles.titulo}>
          Que no se te pase
        </ThemedText>
        <Boton
          titulo="Ahora no"
          icono="cerrar"
          soloIcono
          tipo="secundario"
          disabled={activando}
          onPress={onCerrar}
        />
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        Te avisamos si te queda un día para elegir, cuando se sabe si sigues y si te escriben en el
        chat. En tu perfil puedes apagar las que no quieras.
      </ThemedText>
      <Boton
        titulo="Activar notificaciones"
        icono="campana"
        cargando={activando}
        onPress={encender}
      />
    </Tarjeta>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three - Spacing.one },
  icono: {
    width: 44,
    height: 44,
    borderRadius: Radio.medio,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titulo: { flex: 1 },
});
