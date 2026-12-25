import { Tabs } from 'expo-router/js-tabs';

import { StyleSheet, type ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icono, type NombreIcono } from '@/components/icono';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useEsAncho } from '@/hooks/use-ancho';
import { useTemaNavegacion } from '@/hooks/use-tema-navegacion';
import { useTheme } from '@/hooks/use-theme';
import { useNotificaciones } from '@/hooks/use-notificaciones';
import { SinLeerProvider, useSinLeer } from '@/lib/avisos';

const icono = (nombre: NombreIcono) =>
  function IconoMenu({ color }: { color: ColorValue }) {
    return <Icono nombre={nombre} lado={24} tinte={color} />;
  };

const ALTO_MENU = 60;

export default function MenuLayout() {
  useNotificaciones();
  return (
    <SinLeerProvider>
      <Menu />
    </SinLeerProvider>
  );
}

/** Menú principal: abajo en el móvil y a la izquierda en pantallas anchas. */
function Menu() {
  const { sinLeer } = useSinLeer();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const esAncho = useEsAncho();
  const { cabecera } = useTemaNavegacion();
  return (
    <Tabs
      screenOptions={{
        ...cabecera,
        tabBarPosition: esAncho ? 'left' : 'bottom',
        tabBarLabelPosition: esAncho ? 'beside-icon' : 'below-icon',
        tabBarActiveTintColor: esAncho ? theme.ink : theme.primary,
        tabBarActiveBackgroundColor: esAncho ? theme.onInkAccent : undefined,
        tabBarInactiveTintColor: esAncho ? theme.onInkSecondary : theme.textSecondary,
        tabBarLabelStyle: { fontSize: esAncho ? 15 : 12, fontWeight: 700 },
        tabBarStyle: [
          // El alto de serie corta los nombres.
          esAncho
            ? {
                backgroundColor: theme.ink,
                borderColor: theme.inkBorder,
                paddingTop: insets.top + Spacing.six + Spacing.two,
              }
            : {
                backgroundColor: theme.backgroundElement,
                borderColor: theme.marco,
                borderTopWidth: 2,
                height: ALTO_MENU + insets.bottom,
                paddingTop: Spacing.one,
              },
        ],
        // El menú lateral lleva el nombre de la app arriba.
        tabBarBackground: esAncho
          ? () => (
              <ThemedText
                type="subtitle"
                themeColor="onInk"
                style={[styles.marca, { top: insets.top + Spacing.four }]}>
                Última Ronda
              </ThemedText>
            )
          : undefined,
      }}>
      <Tabs.Screen
        name="grupos"
        options={{ title: 'Grupos', headerShown: false, tabBarIcon: icono('grupos') }}
      />
      <Tabs.Screen
        name="calendario"
        options={{ title: 'Calendario', headerShown: false, tabBarIcon: icono('calendario') }}
      />
      <Tabs.Screen
        name="avisos"
        options={{
          title: 'Avisos',
          headerShown: false,
          tabBarIcon: icono('campana'),
          tabBarBadge: sinLeer > 0 ? sinLeer : undefined,
          tabBarBadgeStyle: { backgroundColor: theme.vida, color: theme.vidaOjos, fontWeight: 700 },
          tabBarAccessibilityLabel: sinLeer > 0 ? `Avisos, ${sinLeer} sin leer` : 'Avisos',
        }}
      />
      <Tabs.Screen
        name="perfil"
        options={{ title: 'Perfil', headerShown: false, tabBarIcon: icono('perfil') }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  marca: { position: 'absolute', left: Spacing.four },
});
