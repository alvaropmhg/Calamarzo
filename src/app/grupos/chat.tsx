import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';
import type { Metadata } from 'expo-router/server';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Boton } from '@/components/boton';
import { MensajeChat } from '@/components/mensaje-chat';
import { MensajeError } from '@/components/mensaje-error';
import { Pantalla } from '@/components/pantalla';
import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useConsulta } from '@/hooks/use-consulta';
import { useFotos } from '@/hooks/use-fotos';
import { useTheme } from '@/hooks/use-theme';
import { escucharChat, MAX_TEXTO, pedirChat } from '@/lib/chat';
import { mensajeDeError } from '@/lib/errores';
import { rutaFoto } from '@/lib/fotos';
import { useSesion } from '@/lib/sesion';
import { supabase } from '@/lib/supabase';

export function generateMetadata(): Metadata {
  return { title: 'Chat | Última Ronda' };
}

const TANDA = 50;

export default function ChatScreen() {
  const { id = '' } = useLocalSearchParams<{ id?: string }>();
  const { sesion } = useSesion();
  const usuarioId = sesion?.user.id ?? '';
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const altoCabecera = useHeaderHeight();
  const lista = useRef<ScrollViewInstance>(null);
  const [cuantos, setCuantos] = useState(TANDA);
  const [texto, setTexto] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [errorEnviar, setErrorEnviar] = useState<string | null>(null);

  const pedir = useCallback(() => pedirChat(id, usuarioId, cuantos), [id, usuarioId, cuantos]);
  const { datos, error, recargar } = useConsulta(pedir);
  const autores = [...new Set(datos?.mensajes.map((m) => m.usuario_id))].sort();
  const { fotos } = useFotos(autores.map((autor) => rutaFoto('usuarios', autor)));

  useFocusEffect(
    useCallback(
      () => (usuarioId ? escucharChat(id, recargar) : undefined),
      [id, usuarioId, recargar]
    )
  );

  // Baja al final cuando cambia el último mensaje, pero no al ver los anteriores.
  const ultimo = datos?.mensajes.at(-1)?.id;
  useEffect(() => {
    if (ultimo) {
      lista.current?.scrollToEnd({ animated: false });
    }
  }, [ultimo]);

  async function enviar() {
    if (enviando || !texto.trim()) {
      return;
    }
    setErrorEnviar(null);
    setEnviando(true);
    const { error: fallo } = await supabase
      .from('mensajes')
      .insert({ grupo_id: id, usuario_id: usuarioId, texto: texto.trim() });
    setEnviando(false);
    if (fallo) {
      setErrorEnviar(mensajeDeError(fallo));
      return;
    }
    setTexto('');
    recargar();
  }

  async function borrar(mensajeId: number) {
    setErrorEnviar(null);
    const { error: fallo } = await supabase.from('mensajes').delete().eq('id', mensajeId);
    if (fallo) {
      setErrorEnviar(mensajeDeError(fallo));
    } else {
      recargar();
    }
  }

  if (!datos?.miembro) {
    return (
      <Pantalla>
        <MensajeError>{error}</MensajeError>
        {!error && (
          <ThemedText themeColor="textSecondary">
            {datos ? 'Este grupo no existe o no formas parte de él.' : 'Cargando…'}
          </ThemedText>
        )}
      </Pantalla>
    );
  }
  const { miembro, mensajes, hayAnteriores } = datos;

  return (
    <KeyboardAvoidingView
      style={[styles.pagina, { backgroundColor: theme.background }]}
      behavior="padding"
      keyboardVerticalOffset={altoCabecera}>
      <ScrollView
        ref={lista}
        style={styles.lista}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.contenido}>
        <View style={styles.columna}>
          <ThemedText role="heading" aria-level={1} type="smallBold">
            {miembro.grupos.nombre}
          </ThemedText>
          {hayAnteriores && (
            <Boton
              titulo="Ver mensajes anteriores"
              secundario
              onPress={() => setCuantos(cuantos + TANDA)}
            />
          )}
          {mensajes.length === 0 && (
            <ThemedText themeColor="textSecondary">
              Todavía no hay mensajes. Escribe el primero.
            </ThemedText>
          )}
          {mensajes.map((mensaje) => {
            const esMio = mensaje.usuario_id === usuarioId;
            return (
              <MensajeChat
                key={mensaje.id}
                mensaje={mensaje}
                esMio={esMio}
                foto={fotos[rutaFoto('usuarios', mensaje.usuario_id)]}
                onBorrar={esMio || miembro.rol === 'admin' ? () => borrar(mensaje.id) : undefined}
              />
            );
          })}
        </View>
      </ScrollView>
      <View
        style={[
          styles.pie,
          { borderColor: theme.backgroundSelected, paddingBottom: insets.bottom + Spacing.two },
        ]}>
        <View style={styles.columna}>
          <MensajeError>{errorEnviar ?? error}</MensajeError>
          <View style={styles.escribir}>
            <TextInput
              aria-label="Mensaje"
              placeholder="Escribe un mensaje"
              placeholderTextColor={theme.textSecondary}
              value={texto}
              onChangeText={setTexto}
              maxLength={MAX_TEXTO}
              submitBehavior="submit"
              returnKeyType="send"
              onSubmitEditing={enviar}
              style={[styles.entrada, { color: theme.text, borderColor: theme.textSecondary }]}
            />
            <Boton titulo="Enviar" disabled={enviando || !texto.trim()} onPress={enviar} />
          </View>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  pagina: { flex: 1 },
  lista: { flex: 1 },
  contenido: { flexGrow: 1, alignItems: 'center', padding: Spacing.three },
  columna: { width: '100%', maxWidth: MaxContentWidth, gap: Spacing.two },
  pie: {
    alignItems: 'center',
    borderTopWidth: 1,
    paddingTop: Spacing.two,
    paddingHorizontal: Spacing.three,
  },
  escribir: { flexDirection: 'row', gap: Spacing.two },
  entrada: {
    flex: 1,
    minWidth: 0,
    minHeight: 48,
    borderWidth: 1,
    borderRadius: Spacing.three,
    paddingHorizontal: Spacing.three,
    // Con menos de 16, el iPhone amplía la página al escribir.
    fontSize: 16,
  },
});
