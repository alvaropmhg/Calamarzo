import { Tabs } from 'expo-router/js-tabs';

import { StyleSheet, type ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icono, type NombreIcono } from '@/components/icono';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useEsAncho } from '@/hooks/use-ancho';
import { useTemaNavegacion } from '@/hooks/use-tema-navegacion';
import { useTheme } from '@/hooks/use-theme';

const icono = (nombre: NombreIcono) =>
  function IconoMenu({ color }: { color: ColorValue }) {
    return <Icono nombre={nombre} lado={24} tinte={color} />;
  };

const ALTO_MENU = 60;

/** Menú principal: abajo en el móvil y a la izquierda en pantallas anchas. */
export default function MenuLayout() {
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
        tabBarActiveTintColor: esAncho ? theme.onPrimary : theme.primary,
        tabBarActiveBackgroundColor: esAncho ? theme.primary : undefined,
        tabBarInactiveTintColor: theme.onInkSecondary,
        tabBarLabelStyle: { fontSize: esAncho ? 15 : 12, fontWeight: 600 },
        tabBarStyle: [
          { backgroundColor: theme.ink, borderColor: theme.inkBorder },
          // El alto de serie corta los nombres.
          esAncho
            ? { paddingTop: insets.top + Spacing.six + Spacing.two }
            : { height: ALTO_MENU + insets.bottom, paddingTop: Spacing.one },
        ],
        // El menú lateral lleva el nombre de la app arriba.
        tabBarBackground: esAncho
          ? () => (
              <ThemedText
                type="subtitle"
                themeColor="primary"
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
        options={{ title: 'Calendario', tabBarIcon: icono('calendario') }}
      />
      <Tabs.Screen
        name="perfil"
        options={{ title: 'Perfil', headerShown: false, tabBarIcon: icono('perfil') }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  marca: { position: 'absolute', left: Spacing.four, textTransform: 'uppercase' },
});
