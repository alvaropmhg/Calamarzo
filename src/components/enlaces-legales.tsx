import { Link } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';

const ENLACES = [
  { href: '/privacidad', titulo: 'Privacidad' },
  { href: '/normas', titulo: 'Normas de uso' },
  { href: '/eliminar-cuenta', titulo: 'Eliminar mi cuenta' },
] as const;

/** `alRegistrarse` quita el de eliminar la cuenta, que ahí no hace falta. */
export function EnlacesLegales({ alRegistrarse }: { alRegistrarse?: boolean }) {
  const enlaces = alRegistrarse ? ENLACES.slice(0, 2) : ENLACES;
  return (
    <View style={styles.enlaces}>
      {enlaces.map(({ href, titulo }) => (
        <Link key={href} href={href}>
          <ThemedText type="link" themeColor="accent" style={styles.enlace}>
            {titulo}
          </ThemedText>
        </Link>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  enlaces: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    columnGap: Spacing.four,
    rowGap: Spacing.one,
  },
  enlace: { fontWeight: 600 },
});
