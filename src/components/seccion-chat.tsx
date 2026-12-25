import { useFocusEffect } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  type ScrollViewInstance,
} from 'react-native';

import { Bloquear } from '@/components/bloquear';
import { Boton } from '@/components/boton';
import { Denunciar, type Denunciado } from '@/components/denunciar';
import { Cargando, Vacio } from '@/components/estado';
import { MensajeChat } from '@/components/mensaje-chat';
import { MensajeError } from '@/components/mensaje-error';
import { NormasChat } from '@/components/normas-chat';
import { Pantalla } from '@/components/pantalla';
import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Radio, Spacing } from '@/constants/theme';
import { useAhora } from '@/hooks/use-ahora';
import { useConsulta } from '@/hooks/use-consulta';
import { useFotos } from '@/hooks/use-fotos';
import { useTheme } from '@/hooks/use-theme';
import { escucharChat, MAX_TEXTO, pedirChat, type Mensaje } from '@/lib/chat';
import { mensajeDeError } from '@/lib/errores';
import { diaCercano } from '@/lib/fechas';
import { rutaFoto } from '@/lib/fotos';
import { pedirPerfil } from '@/lib/perfil';
import { useSesion } from '@/lib/sesion';
import { supabase } from '@/lib/supabase';

const TANDA = 50;

/** Para una frase, como «¿Bloquear a…?». */
const nombrePara = (mensaje: Mensaje) =>
  (mensaje.usuarios as Mensaje['usuarios'] | null)?.nick ?? 'esta persona';

type SeccionChatProps = { grupoId: string; administro: boolean };

export function SeccionChat({ grupoId, administro }: SeccionChatProps) {
  const { sesion } = useSesion();
  const usuarioId = sesion?.user.id ?? '';
  const theme = useTheme();
  const ahora = useAhora();
  const altoCabecera = useHeaderHeight();
  const lista = useRef<ScrollViewInstance>(null);
  const [cuantos, setCuantos] = useState(TANDA);
  const [texto, setTexto] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [errorEnviar, setErrorEnviar] = useState<string | null>(null);

  const pedir = useCallback(() => pedirChat(grupoId, cuantos), [grupoId, cuantos]);
  const { datos, error, recargar } = useConsulta(pedir, `chat:${grupoId}`);
  const pedirMio = useCallback(() => pedirPerfil(usuarioId), [usuarioId]);
  const { datos: perfil, recargar: recargarPerfil } = useConsulta(pedirMio, 'perfil');
  const [denunciado, setDenunciado] = useState<Denunciado | null>(null);
  const [aBloquear, setABloquear] = useState<{ usuarioId: string; nombre: string } | null>(null);
  const autores = [...new Set(datos?.mensajes.map((m) => m.usuario_id))].sort();
  const { fotos } = useFotos(autores.map((autor) => rutaFoto('usuarios', autor)));

  useFocusEffect(
    useCallback(
      () => (usuarioId ? escucharChat(grupoId, recargar) : undefined),
      [grupoId, usuarioId, recargar]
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
      .insert({ grupo_id: grupoId, usuario_id: usuarioId, texto: texto.trim() });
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

  if (!datos) {
    return <Pantalla>{error ? <MensajeError>{error}</MensajeError> : <Cargando />}</Pantalla>;
  }
  const { mensajes, hayAnteriores } = datos;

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
          {hayAnteriores && (
            <Boton
              titulo="Ver mensajes anteriores"
              tipo="secundario"
              onPress={() => setCuantos(cuantos + TANDA)}
            />
          )}
          {mensajes.length === 0 && (
            <Vacio
              titulo="Todavía no hay mensajes"
              texto="Escribe el primero. Solo lo verá la gente del grupo."
            />
          )}
          {mensajes.map((mensaje, i) => {
            const fecha = diaCercano(mensaje.created_at, ahora);
            const cambiaElDia = i === 0 || diaCercano(mensajes[i - 1].created_at, ahora) !== fecha;
            const esMio = mensaje.usuario_id === usuarioId;
            return (
              <Fragment key={mensaje.id}>
                {cambiaElDia && (
                  <ThemedText type="smallBold" themeColor="textSecondary" style={styles.dia}>
                    {fecha}
                  </ThemedText>
                )}
                <MensajeChat
                  mensaje={mensaje}
                  esMio={esMio}
                  foto={fotos[rutaFoto('usuarios', mensaje.usuario_id)]}
                  onBorrar={esMio || administro ? () => borrar(mensaje.id) : undefined}
                  onDenunciar={
                    esMio
                      ? undefined
                      : () =>
                          setDenunciado({
                            grupoId,
                            mensajeId: mensaje.id,
                            usuarioId: mensaje.usuario_id,
                            nombre: nombrePara(mensaje),
                          })
                  }
                  onBloquear={
                    esMio
                      ? undefined
                      : () =>
                          setABloquear({
                            usuarioId: mensaje.usuario_id,
                            nombre: nombrePara(mensaje),
                          })
                  }
                />
              </Fragment>
            );
          })}
        </View>
      </ScrollView>
      <View
        style={[
          styles.pie,
          { borderColor: theme.border, backgroundColor: theme.backgroundElement },
        ]}>
        <View style={styles.columna}>
          <MensajeError>{errorEnviar ?? error}</MensajeError>
          {perfil && !perfil.normas_aceptadas_en ? (
            <NormasChat onAceptadas={recargarPerfil} />
          ) : (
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
                style={[
                  styles.entrada,
                  {
                    color: theme.text,
                    backgroundColor: theme.background,
                    borderColor: theme.border,
                  },
                ]}
              />
              <Boton
                titulo="Enviar"
                icono="enviar"
                soloIcono
                disabled={enviando || !texto.trim()}
                onPress={enviar}
              />
            </View>
          )}
        </View>
      </View>
      {denunciado && (
        <Denunciar
          denunciado={denunciado}
          onCerrar={() => setDenunciado(null)}
          onBloqueado={recargar}
        />
      )}
      {aBloquear && (
        <Bloquear {...aBloquear} onCerrar={() => setABloquear(null)} onBloqueado={recargar} />
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  pagina: { flex: 1 },
  lista: { flex: 1 },
  contenido: { flexGrow: 1, alignItems: 'center', padding: Spacing.three },
  columna: { width: '100%', maxWidth: MaxContentWidth, gap: Spacing.two },
  dia: { textAlign: 'center', paddingVertical: Spacing.one },
  pie: {
    alignItems: 'center',
    borderTopWidth: 1,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
  },
  escribir: { flexDirection: 'row', gap: Spacing.two },
  entrada: {
    flex: 1,
    minWidth: 0,
    minHeight: 48,
    borderWidth: 1,
    borderRadius: Radio.medio,
    paddingHorizontal: Spacing.three,
    // Con menos de 16, el iPhone amplía la página al escribir.
    fontSize: 16,
  },
});
