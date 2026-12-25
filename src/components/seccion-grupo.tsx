import { router } from 'expo-router';
import { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { useAviso } from '@/components/aviso';
import { Boton } from '@/components/boton';
import { Confirmar } from '@/components/confirmar';
import { Denunciar } from '@/components/denunciar';
import { GuiaRapida } from '@/components/guia-rapida';
import { JugadoresGrupo } from '@/components/jugadores-grupo';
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

type SeccionGrupoProps = {
  grupo: Grupo;
  administro: boolean;
  fotos: Record<string, string>;
  onCambio: () => void;
};

/** Código, miembros y salir del grupo. */
export function SeccionGrupo({ grupo, administro, fotos, onCambio }: SeccionGrupoProps) {
  const { sesion } = useSesion();
  const avisar = useAviso();
  const [viendoGuia, setViendoGuia] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const [denunciando, setDenunciando] = useState(false);
  const [saliendo, setSaliendo] = useState(false);
  const [confirmandoCodigo, setConfirmandoCodigo] = useState(false);
  const [cambiandoCodigo, setCambiandoCodigo] = useState(false);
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

  async function cambiarCodigo() {
    setCambiandoCodigo(true);
    const { error: fallo } = await supabase.rpc('cambiar_codigo', { p_grupo_id: grupo.id });
    setCambiandoCodigo(false);
    setConfirmandoCodigo(false);
    setError(fallo && mensajeDeError(fallo));
    if (!fallo) {
      avisar('Código cambiado');
      onCambio();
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
          <ThemedText type="title" selectable style={styles.letras}>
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
        {administro && (
          <Boton
            titulo="Cambiar el código"
            tipo="secundario"
            onPress={() => setConfirmandoCodigo(true)}
          />
        )}
      </Tarjeta>
      <JugadoresGrupo grupo={grupo} administro={administro} fotos={fotos} onCambio={onCambio} />
      <Boton
        titulo="Cómo se juega"
        icono="calamar"
        tipo="secundario"
        onPress={() => setViendoGuia(true)}
      />
      {viendoGuia && <GuiaRapida grupo={grupo} onCerrar={() => setViendoGuia(false)} />}
      <MensajeError>{error}</MensajeError>
      {!administro && (
        <Boton
          titulo="Denunciar el grupo"
          icono="bandera"
          tipo="secundario"
          onPress={() => setDenunciando(true)}
        />
      )}
      <Boton
        titulo="Salir del grupo"
        icono="salir"
        tipo="peligro"
        onPress={() => setConfirmando(true)}
      />
      {denunciando && (
        <Denunciar
          denunciado={{ grupoId: grupo.id, nombre: grupo.nombre }}
          onCerrar={() => setDenunciando(false)}
        />
      )}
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
      <Confirmar
        visible={confirmandoCodigo}
        titulo="¿Cambiar el código?"
        texto="El código y los enlaces que ya hayas enviado dejarán de valer. Quien ya está en el grupo se queda."
        accion="Sí, cambiar"
        cargando={cambiandoCodigo}
        onConfirmar={cambiarCodigo}
        onCancelar={() => setConfirmandoCodigo(false)}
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
  letras: { fontSize: 44, lineHeight: 48, letterSpacing: 2 },
});
