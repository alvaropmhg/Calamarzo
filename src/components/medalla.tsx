import { StyleSheet, View } from 'react-native';

import { Icono, type NombreIcono } from '@/components/icono';
import { useTheme } from '@/hooks/use-theme';

const ICONOS: Record<string, NombreIcono> = {
  estreno: 'listo',
  viajero: 'enviar',
  segunda_vida: 'corazon',
  campeon: 'trofeo',
  tricampeon: 'trofeo',
};

type MedallaProps = { codigo: string; conseguida: boolean; lado?: number };

/** Dibujo de un logro, en dorado cuando ya se tiene. */
export function Medalla({ codigo, conseguida, lado = 48 }: MedallaProps) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.medalla,
        {
          width: lado,
          height: lado,
          backgroundColor: conseguida ? theme.goldSoft : theme.backgroundSelected,
          borderColor: conseguida ? theme.gold : 'transparent',
        },
      ]}>
      <Icono
        nombre={ICONOS[codigo] ?? 'medalla'}
        lado={lado / 2}
        color={conseguida ? 'gold' : 'textSecondary'}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  medalla: { borderRadius: 99, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
});
