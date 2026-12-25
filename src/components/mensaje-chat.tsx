import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Foto } from '@/components/foto';
import { Icono } from '@/components/icono';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radio, Spacing } from '@/constants/theme';
import type { Mensaje } from '@/lib/chat';
import { hora } from '@/lib/fechas';

type MensajeChatProps = {
  mensaje: Mensaje;
  esMio: boolean;
  foto?: string;
  /** Solo si esta persona puede borrarlo. */
  onBorrar?: () => void;
  /** Solo en los mensajes de otras personas. */
  onDenunciar?: () => void;
  onBloquear?: () => void;
};

export function MensajeChat({
  mensaje,
  esMio,
  foto,
  onBorrar,
  onDenunciar,
  onBloquear,
}: MensajeChatProps) {
  const [confirmando, setConfirmando] = useState(false);
  const [abierto, setAbierto] = useState(false);
  // Quien sale del grupo deja de verse, aunque sus mensajes sigan aquí.
  const nick = (mensaje.usuarios as Mensaje['usuarios'] | null)?.nick ?? 'Ya no está en el grupo';

  return (
    <View style={[styles.fila, esMio && styles.mia]}>
      {!esMio && <Foto uri={foto} nombre={nick} />}
      <ThemedView type={esMio ? 'primarySoft' : 'backgroundElement'} style={styles.burbuja}>
        {!esMio && <ThemedText type="smallBold">{nick}</ThemedText>}
        <ThemedText selectable>{mensaje.texto}</ThemedText>
        <View style={styles.pie}>
          <ThemedText type="small" themeColor="textSecondary">
            {hora(mensaje.created_at)}
          </ThemedText>
          {(onBorrar || onDenunciar || onBloquear) && (
            <Pressable
              role="button"
              aria-label={esMio ? 'Opciones de tu mensaje' : `Opciones del mensaje de ${nick}`}
              aria-expanded={abierto}
              hitSlop={Spacing.three}
              onPress={() => {
                setAbierto(!abierto);
                setConfirmando(false);
              }}
              style={styles.menu}>
              <Icono nombre="menu" lado={18} color="textSecondary" />
            </Pressable>
          )}
          {abierto && onBorrar && (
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
          {abierto && !confirmando && onDenunciar && (
            <Pressable role="button" hitSlop={Spacing.two} onPress={onDenunciar}>
              <ThemedText type="small" themeColor="textSecondary">
                Denunciar
              </ThemedText>
            </Pressable>
          )}
          {abierto && !confirmando && onBloquear && (
            <Pressable role="button" hitSlop={Spacing.two} onPress={onBloquear}>
              <ThemedText type="small" themeColor="textSecondary">
                Bloquear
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
    borderRadius: Radio.medio,
    gap: Spacing.half,
  },
  menu: { width: 24, height: 24, alignItems: 'center', justifyContent: 'center' },
  pie: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', columnGap: Spacing.three },
});
