import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Foto } from '@/components/foto';
import { Icono } from '@/components/icono';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radio, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { nickDe, REACCIONES, type Mensaje } from '@/lib/chat';
import { hora } from '@/lib/fechas';
import { enLista } from '@/lib/textos';

type MensajeChatProps = {
  mensaje: Mensaje;
  usuarioId: string;
  foto?: string;
  /** Al abrir o cerrar las opciones, que cambia lo que ocupa. */
  onOpciones: () => void;
  onResponder: () => void;
  /** Con `null`, quita la reacción. */
  onReaccionar: (emoji: string | null) => void;
  /** Solo si el mensaje al que responde está en pantalla. */
  onVerOriginal?: () => void;
  /** Solo si esta persona puede borrarlo. */
  onBorrar?: () => void;
  /** Solo en los mensajes de otras personas. */
  onDenunciar?: () => void;
  onBloquear?: () => void;
};

export function MensajeChat({
  mensaje,
  usuarioId,
  foto,
  onOpciones,
  onResponder,
  onReaccionar,
  onVerOriginal,
  onBorrar,
  onDenunciar,
  onBloquear,
}: MensajeChatProps) {
  const [confirmando, setConfirmando] = useState(false);
  const [abierto, setAbierto] = useState(false);
  const theme = useTheme();
  const esMio = mensaje.usuario_id === usuarioId;
  const nick = nickDe(mensaje) ?? 'Ya no está en el grupo';
  const { original } = mensaje;
  const mia = mensaje.reacciones.find((r) => r.usuario_id === usuarioId)?.emoji;
  const reacciones = REACCIONES.map(({ emoji, nombre }) => ({
    emoji,
    nombre,
    de: mensaje.reacciones.filter((r) => r.emoji === emoji),
  })).filter(({ de }) => de.length > 0);

  /** Pone el emoji o, si ya era el mío, lo quita. */
  function elegir(emoji: string) {
    onReaccionar(emoji === mia ? null : emoji);
    setAbierto(false);
  }

  return (
    <View style={[styles.fila, esMio && styles.mia]}>
      {!esMio && <Foto uri={foto} nombre={nick} />}
      <ThemedView type={esMio ? 'primarySoft' : 'backgroundElement'} style={styles.burbuja}>
        {!esMio && <ThemedText type="smallBold">{nick}</ThemedText>}
        {mensaje.responde_a && (
          <Pressable
            role={onVerOriginal && 'button'}
            aria-label={onVerOriginal && 'Ver el mensaje al que responde'}
            disabled={!onVerOriginal}
            onPress={onVerOriginal}
            style={[
              styles.cita,
              { backgroundColor: theme.background, borderColor: theme.primary },
            ]}>
            {original ? (
              <>
                <ThemedText type="smallBold" themeColor="accent">
                  {nickDe(original) ?? 'Ya no está en el grupo'}
                </ThemedText>
                <ThemedText type="small" numberOfLines={2}>
                  {original.texto}
                </ThemedText>
              </>
            ) : (
              <ThemedText type="small" themeColor="textSecondary">
                No puedes ver este mensaje
              </ThemedText>
            )}
          </Pressable>
        )}
        <ThemedText selectable>{mensaje.texto}</ThemedText>
        {reacciones.length > 0 && (
          <View style={styles.reacciones}>
            {reacciones.map(({ emoji, nombre, de }) => (
              <Pressable
                key={emoji}
                role="button"
                aria-label={`${emoji === mia ? 'Quitar' : 'Añadir'} ${nombre}. Hay ${de.length}`}
                hitSlop={Spacing.one}
                onPress={() => elegir(emoji)}
                style={({ pressed }) => [
                  styles.reaccion,
                  {
                    backgroundColor: theme.background,
                    borderColor: theme[emoji === mia ? 'primary' : 'border'],
                  },
                  pressed && styles.pulsado,
                ]}>
                <ThemedText type="smallBold">{`${emoji} ${de.length}`}</ThemedText>
              </Pressable>
            ))}
          </View>
        )}
        <View style={styles.pie}>
          <ThemedText type="small" themeColor="textSecondary">
            {hora(mensaje.created_at)}
          </ThemedText>
          <Pressable
            role="button"
            aria-label={esMio ? 'Opciones de tu mensaje' : `Opciones del mensaje de ${nick}`}
            aria-expanded={abierto}
            hitSlop={Spacing.three}
            onPress={() => {
              onOpciones();
              setAbierto(!abierto);
              setConfirmando(false);
            }}
            style={styles.menu}>
            <Icono nombre="menu" lado={18} color="textSecondary" />
          </Pressable>
          {abierto && !confirmando && (
            <Pressable
              role="button"
              hitSlop={Spacing.two}
              onPress={() => {
                setAbierto(false);
                onResponder();
              }}>
              <ThemedText type="smallBold" themeColor="accent">
                Responder
              </ThemedText>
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
        {abierto && !confirmando && (
          <>
            <View style={styles.elegir}>
              {REACCIONES.map(({ emoji, nombre }) => (
                <Pressable
                  key={emoji}
                  role="button"
                  aria-label={`${emoji === mia ? 'Quitar' : 'Reaccionar con'} ${nombre}`}
                  onPress={() => elegir(emoji)}
                  style={({ pressed }) => [
                    styles.opcion,
                    emoji === mia && { backgroundColor: theme.backgroundSelected },
                    pressed && styles.pulsado,
                  ]}>
                  <ThemedText style={styles.emoji}>{emoji}</ThemedText>
                </Pressable>
              ))}
            </View>
            {reacciones.map(({ emoji, de }) => (
              <ThemedText key={emoji} type="small" themeColor="textSecondary">
                {`${emoji} ${enLista(
                  de.map((r) =>
                    r.usuario_id === usuarioId ? 'Tú' : (nickDe(r) ?? 'alguien que ya no está')
                  )
                )}`}
              </ThemedText>
            ))}
          </>
        )}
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
  cita: {
    borderLeftWidth: 3,
    borderRadius: Spacing.one,
    paddingVertical: Spacing.one,
    paddingHorizontal: Spacing.two,
    marginVertical: Spacing.half,
  },
  reacciones: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.one,
    marginVertical: Spacing.one,
  },
  reaccion: {
    minHeight: 32,
    justifyContent: 'center',
    paddingHorizontal: Spacing.two,
    borderWidth: 1,
    borderRadius: 16,
  },
  elegir: { flexDirection: 'row' },
  opcion: {
    flexBasis: 38,
    flexShrink: 1,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radio.pequeno,
  },
  emoji: { fontSize: 24, lineHeight: 32 },
  pulsado: { opacity: 0.6 },
  menu: { width: 24, height: 24, alignItems: 'center', justifyContent: 'center' },
  pie: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', columnGap: Spacing.three },
});
