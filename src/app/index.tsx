import { router, useFocusEffect, type Href } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';

import { Boton } from '@/components/boton';
import { CabeceraOscura } from '@/components/cabecera-oscura';
import { EnlacesLegales } from '@/components/enlaces-legales';
import { Cargando } from '@/components/estado';
import { Pantalla } from '@/components/pantalla';
import { PonerEnMovil } from '@/components/poner-en-movil';
import { Tarjeta } from '@/components/tarjeta';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { invitacionPendiente } from '@/lib/invitacion';
import { useSesion } from '@/lib/sesion';

export function generateMetadata(): Metadata {
  return {
    title: 'Última Ronda',
    description: 'Elige un equipo cada jornada y aguanta hasta el final.',
  };
}

const REGLAS = [
  {
    titulo: 'Elige un equipo cada jornada',
    texto: 'No puedes repetir equipo en el mismo juego.',
  },
  {
    titulo: 'Si gana, sigues',
    texto: 'Cada grupo decide si el empate también te mantiene dentro.',
  },
  {
    titulo: 'Si pierde, quedas eliminado',
    texto: 'Cuando acaba un juego, tu grupo puede empezar otro.',
  },
];

/** A dónde va quien ya ha entrado: a la invitación que dejó a medias o a sus grupos. */
function destino(): Href {
  const codigo = invitacionPendiente.leer();
  return codigo ? { pathname: '/invitacion', params: { codigo } } : '/grupos';
}

export default function InicioScreen() {
  const { sesion } = useSesion();
  const conSesion = sesion !== null;
  useFocusEffect(
    useCallback(() => {
      if (!conSesion) {
        return;
      }
      // Espera a que la navegación permita las pantallas con sesión. <Redirect> cambia de pantalla
      // antes, el cambio se pierde y al entrar se queda en blanco.
      const espera = setTimeout(() => router.replace(destino()));
      return () => clearTimeout(espera);
    }, [conSesion])
  );
  if (conSesion) {
    return (
      <Pantalla sinCabecera>
        <Cargando />
      </Pantalla>
    );
  }

  return (
    <Pantalla sinCabecera estrecha>
      <CabeceraOscura>
        <ThemedText
          type="title"
          role="heading"
          aria-level={1}
          themeColor="primary"
          style={styles.titulo}>
          Última{'\n'}Ronda
        </ThemedText>
        <ThemedText themeColor="onInk" style={styles.lema}>
          Elige un equipo cada jornada y aguanta hasta el final.
        </ThemedText>
        <View style={styles.botones}>
          <Boton titulo="Crear cuenta" onPress={() => router.push('/registro')} />
          <Boton titulo="Ya tengo cuenta" tipo="oscuro" onPress={() => router.push('/entrar')} />
        </View>
      </CabeceraOscura>
      <PonerEnMovil sitio="portada" />
      <Tarjeta titulo="Cómo se juega">
        {REGLAS.map((regla, i) => (
          <View key={regla.titulo} style={styles.regla}>
            <ThemedText type="subtitle" themeColor="accent" style={styles.numero}>
              {i + 1}
            </ThemedText>
            <View style={styles.textos}>
              <ThemedText type="smallBold">{regla.titulo}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {regla.texto}
              </ThemedText>
            </View>
          </View>
        ))}
      </Tarjeta>
      <EnlacesLegales />
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  titulo: { fontSize: 72, lineHeight: 68, textTransform: 'uppercase' },
  lema: { maxWidth: 260 },
  botones: { gap: Spacing.two, marginTop: Spacing.three },
  regla: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  numero: { width: 24, textAlign: 'center' },
  textos: { flex: 1 },
});
