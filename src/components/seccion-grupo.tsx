import { router } from 'expo-router';
import { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { useAviso } from '@/components/aviso';
import { Boton } from '@/components/boton';
import { ConFoto } from '@/components/con-foto';
import { Confirmar } from '@/components/confirmar';
import { Etiqueta } from '@/components/etiqueta';
import { MensajeError } from '@/components/mensaje-error';
import { Pantalla } from '@/components/pantalla';
import { Tarjeta } from '@/components/tarjeta';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { compartirInvitacion, compartirPorWhatsApp } from '@/lib/compartir';
import { mensajeDeError } from '@/lib/errores';
import { quitarFoto, rutaFoto } from '@/lib/fotos';
import type { Grupo } from '@/lib/grupos';
import { useSesion } from '@/lib/sesion';
import { supabase } from '@/lib/supabase';

type SeccionGrupoProps = { grupo: Grupo; fotos: Record<string, string> };

/** Código, miembros y salir del grupo. */
export function SeccionGrupo({ grupo, fotos }: SeccionGrupoProps) {
  const { sesion } = useSesion();
  const avisar = useAviso();
  const [confirmando, setConfirmando] = useState(false);
  const [saliendo, setSaliendo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const soloYo = grupo.miembros_grupo.length === 1;

  async function compartir() {
    try {
      if (await compartirInvitacion(grupo)) {
        avisar('Enlace copiado');
      }
    } catch {
      avisar('No se ha podido compartir. Selecciona el código y cópialo.');
    }
  }

  async function abrirWhatsApp() {
    try {
      await compartirPorWhatsApp(grupo);
    } catch {
      avisar('No se ha podido abrir WhatsApp.');
    }
  }

  async function intentarSalir() {
    // Al salir la última persona se borra el grupo, y después ya nadie podría borrar su foto.
    const ruta = rutaFoto('grupos', grupo.id);
    if (soloYo && fotos[ruta]) {
      const falloFoto = await quitarFoto(ruta);
      if (falloFoto) {
        return falloFoto;
      }
    }
    const { error: fallo } = await supabase
      .from('miembros_grupo')
      .delete()
      .eq('grupo_id', grupo.id)
      .eq('usuario_id', sesion?.user.id ?? '');
    return fallo ? mensajeDeError(fallo) : null;
  }

  async function salir() {
    setSaliendo(true);
    const fallo = await intentarSalir();
    setSaliendo(false);
    setConfirmando(false);
    setError(fallo);
    if (!fallo) {
      avisar(`Has salido de ${grupo.nombre}`);
      router.dismissTo('/grupos');
    }
  }

  return (
    <Pantalla>
      {grupo.descripcion !== '' && <ThemedText>{grupo.descripcion}</ThemedText>}
      <Tarjeta titulo="Invita a tus amigos">
        <ThemedText type="small" themeColor="textSecondary">
          Envíales el enlace para unirse o dales este código.
        </ThemedText>
        <View style={styles.codigo}>
          <ThemedText type="subtitle" selectable style={styles.letras}>
            {grupo.codigo}
          </ThemedText>
          <Boton
            titulo={Platform.OS === 'web' ? 'Copiar enlace' : 'Compartir'}
            icono="copiar"
            tipo="secundario"
            onPress={compartir}
          />
        </View>
        <Boton titulo="Compartir por WhatsApp" icono="chat" onPress={abrirWhatsApp} />
      </Tarjeta>
      <Tarjeta titulo={`Jugadores (${grupo.miembros_grupo.length} de ${grupo.max_participantes})`}>
        {grupo.miembros_grupo.map((miembro) => (
          <View key={miembro.usuario_id} style={styles.miembro}>
            <ConFoto
              uri={fotos[rutaFoto('usuarios', miembro.usuario_id)]}
              nombre={miembro.usuarios.nick}>
              <ThemedText>
                {miembro.usuarios.nick}
                {miembro.usuario_id === sesion?.user.id && ' (tú)'}
              </ThemedText>
            </ConFoto>
            {miembro.rol === 'admin' && <Etiqueta>Administra</Etiqueta>}
          </View>
        ))}
      </Tarjeta>
      <MensajeError>{error}</MensajeError>
      <Boton
        titulo="Salir del grupo"
        icono="salir"
        tipo="peligro"
        onPress={() => setConfirmando(true)}
      />
      <Confirmar
        visible={confirmando}
        titulo={`¿Salir de ${grupo.nombre}?`}
        texto={
          soloYo
            ? 'Eres la única persona del grupo. Si sales, se borrará.'
            : 'Dejarás de ver el grupo. Para volver necesitarás el código.'
        }
        accion="Sí, salir"
        cargando={saliendo}
        onConfirmar={salir}
        onCancelar={() => setConfirmando(false)}
      />
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  codigo: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  letras: { letterSpacing: 3 },
  miembro: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
});
