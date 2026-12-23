import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, StyleSheet, View } from 'react-native';

import { Boton } from '@/components/boton';
import { ThemedText } from '@/components/themed-text';
import { Radio, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type ConfirmarProps = {
  visible: boolean;
  titulo: string;
  texto: string;
  accion: string;
  cargando?: boolean;
  /** Impide confirmar, por ejemplo mientras falta escribir algo. */
  bloqueado?: boolean;
  children?: ReactNode;
  onConfirmar: () => void;
  onCancelar: () => void;
};

/** Pregunta antes de algo que no se puede deshacer. */
export function Confirmar({
  visible,
  titulo,
  texto,
  accion,
  cargando,
  bloqueado,
  children,
  onConfirmar,
  onCancelar,
}: ConfirmarProps) {
  const theme = useTheme();
  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onCancelar}>
      <KeyboardAvoidingView behavior="padding" style={styles.pantalla}>
        <Pressable
          aria-hidden
          tabIndex={-1}
          style={[StyleSheet.absoluteFill, styles.fondo]}
          onPress={onCancelar}
        />
        <View style={[styles.caja, { backgroundColor: theme.backgroundElement }]}>
          <ThemedText type="heading" role="heading" aria-level={2}>
            {titulo}
          </ThemedText>
          <ThemedText themeColor="textSecondary">{texto}</ThemedText>
          {children}
          <Boton
            titulo={accion}
            tipo="peligro"
            cargando={cargando}
            disabled={bloqueado}
            onPress={onConfirmar}
          />
          <Boton titulo="Cancelar" tipo="secundario" onPress={onCancelar} />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.four },
  fondo: { backgroundColor: 'rgba(0, 0, 0, 0.5)' },
  caja: {
    width: '100%',
    maxWidth: 400,
    padding: Spacing.four,
    borderRadius: Radio.grande,
    gap: Spacing.three - Spacing.one,
  },
});
