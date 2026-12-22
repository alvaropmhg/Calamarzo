import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Foto } from '@/components/foto';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import type { Mensaje } from '@/lib/chat';
import { fechaCorta } from '@/lib/fechas';

type MensajeChatProps = {
  mensaje: Mensaje;
  esMio: boolean;
  foto?: string;
  /** Solo si esta persona puede borrarlo. */
  onBorrar?: () => void;
};

export function MensajeChat({ mensaje, esMio, foto, onBorrar }: MensajeChatProps) {
  const [confirmando, setConfirmando] = useState(false);
  // Quien sale del grupo deja de verse, aunque sus mensajes sigan aquí.
  const nick = (mensaje.usuarios as Mensaje['usuarios'] | null)?.nick ?? 'Ya no está en el grupo';

  return (
    <View style={[styles.fila, esMio && styles.mia]}>
      {!esMio && <Foto uri={foto} nombre={nick} />}
      <ThemedView type={esMio ? 'backgroundSelected' : 'backgroundElement'} style={styles.burbuja}>
        {!esMio && <ThemedText type="smallBold">{nick}</ThemedText>}
        <ThemedText selectable>{mensaje.texto}</ThemedText>
        <View style={styles.pie}>
          <ThemedText type="small" themeColor="textSecondary">
            {fechaCorta(mensaje.created_at)}
          </ThemedText>
          {onBorrar && (
            <Pressable
              role="button"
              hitSlop={Spacing.two}
              onPress={confirmando ? onBorrar : () => setConfirmando(true)}>
              <ThemedText type="small" themeColor={confirmando ? 'error' : 'textSecondary'}>
                {confirmando ? 'Sí, borrar' : 'Borrar'}
              </ThemedText>
            </Pressable>
          )}
          {confirmando && (
            <Pressable role="button" hitSlop={Spacing.two} onPress={() => setConfirmando(false)}>
              <ThemedText type="small" themeColor="textSecondary">
                Cancelar
              </ThemedText>
            </Pressable>
          )}
        </View>
      </ThemedView>
    </View>
  );
}

const styles = StyleSheet.create({
  fila: {
    flexDirection: 'row',
    gap: Spacing.two,
    alignItems: 'flex-end',
    marginRight: Spacing.five,
  },
  mia: { justifyContent: 'flex-end', marginRight: 0, marginLeft: Spacing.five },
  burbuja: {
    flexShrink: 1,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: Spacing.three,
    gap: Spacing.half,
  },
  pie: { flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.three },
});
