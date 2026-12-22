import {
  createContext,
  use,
  useCallback,
  useEffect,
  useState,
  type PropsWithChildren,
} from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icono } from '@/components/icono';
import { ThemedText } from '@/components/themed-text';
import { Radio, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const DURACION = 3000;

const AvisoContext = createContext<(texto: string) => void>(() => {});

/** Devuelve una función que enseña un mensaje breve, por ejemplo «Cambios guardados». */
export const useAviso = () => use(AvisoContext);

export function AvisoProvider({ children }: PropsWithChildren) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  // Un objeto nuevo cada vez, para que repetir el mismo texto vuelva a contar el tiempo.
  const [aviso, setAviso] = useState<{ texto: string } | null>(null);
  const avisar = useCallback((texto: string) => setAviso({ texto }), []);

  useEffect(() => {
    if (!aviso) {
      return;
    }
    const espera = setTimeout(() => setAviso(null), DURACION);
    return () => clearTimeout(espera);
  }, [aviso]);

  return (
    <AvisoContext value={avisar}>
      {children}
      <View role="status" aria-live="polite" style={[styles.zona, { bottom: insets.bottom + 136 }]}>
        {aviso && (
          <View style={[styles.aviso, { backgroundColor: theme.text }]}>
            <Icono nombre="listo" lado={18} color="background" />
            <ThemedText type="smallBold" themeColor="background" style={styles.texto}>
              {aviso.texto}
            </ThemedText>
          </View>
        )}
      </View>
    </AvisoContext>
  );
}

const styles = StyleSheet.create({
  zona: {
    position: 'absolute',
    left: Spacing.three,
    right: Spacing.three,
    alignItems: 'center',
    pointerEvents: 'none',
  },
  aviso: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.two + Spacing.half,
    paddingHorizontal: Spacing.three,
    borderRadius: Radio.medio,
  },
  texto: { flexShrink: 1 },
});
