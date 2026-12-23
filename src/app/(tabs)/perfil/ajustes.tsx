import { router } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import { useCallback, useState } from 'react';

import { useAviso } from '@/components/aviso';
import { Boton } from '@/components/boton';
import { Campo } from '@/components/campo';
import { ElegirFoto } from '@/components/elegir-foto';
import { Cargando } from '@/components/estado';
import { Guardar } from '@/components/guardar';
import { MensajeError } from '@/components/mensaje-error';
import { Pantalla } from '@/components/pantalla';
import { Tarjeta } from '@/components/tarjeta';
import { ThemedText } from '@/components/themed-text';
import { useConsulta } from '@/hooks/use-consulta';
import { useFotos } from '@/hooks/use-fotos';
import { mensajeDeError } from '@/lib/errores';
import { guardarFoto, rutaFoto, type CambioFoto } from '@/lib/fotos';
import { revisarNick } from '@/lib/nick';
import { pedirPerfil } from '@/lib/perfil';
import { useSesion } from '@/lib/sesion';
import { supabase } from '@/lib/supabase';

export function generateMetadata(): Metadata {
  return { title: 'Ajustes del perfil | Última Ronda' };
}

export default function AjustesPerfilScreen() {
  const { sesion } = useSesion();
  const usuarioId = sesion?.user.id ?? '';
  const avisar = useAviso();
  const pedir = useCallback(() => pedirPerfil(usuarioId), [usuarioId]);
  const { datos: perfil, error: errorPerfil } = useConsulta(pedir, 'perfil');
  const ruta = rutaFoto('usuarios', usuarioId);
  const { fotos } = useFotos([ruta]);
  // null mientras no se ha tocado, para que valga lo que llegue de la base de datos.
  const [nickNuevo, setNickNuevo] = useState<string | null>(null);
  const [foto, setFoto] = useState<CambioFoto>(null);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!perfil) {
    return (
      <Pantalla estrecha>
        {errorPerfil ? <MensajeError>{errorPerfil}</MensajeError> : <Cargando />}
      </Pantalla>
    );
  }
  const nick = nickNuevo ?? perfil.nick;
  const nickCambiado = nick.trim() !== perfil.nick;

  async function guardar() {
    const nickLimpio = nick.trim();
    const problema = nickCambiado ? revisarNick(nickLimpio) : null;
    setError(problema);
    if (problema) {
      return;
    }
    setGuardando(true);
    if (nickCambiado) {
      const { error: fallo } = await supabase
        .from('usuarios')
        .update({ nick: nickLimpio })
        .eq('id', usuarioId);
      if (fallo) {
        setGuardando(false);
        // 23505: ya existe otro igual.
        setError(fallo.code === '23505' ? 'Ese nick ya está cogido.' : mensajeDeError(fallo));
        return;
      }
    }
    const falloFoto = await guardarFoto(ruta, foto);
    setGuardando(false);
    if (falloFoto) {
      setError(falloFoto);
      return;
    }
    avisar('Cambios guardados');
    router.dismissTo('/perfil');
  }

  return (
    <Pantalla estrecha>
      <Tarjeta titulo="Foto">
        <ElegirFoto nombre={nick} uri={fotos[ruta]} cambio={foto} onCambio={setFoto} />
      </Tarjeta>
      <Tarjeta titulo="Tus datos">
        <Campo
          etiqueta="Nick"
          ayuda="Es el nombre que ven los demás jugadores."
          value={nick}
          onChangeText={setNickNuevo}
          autoCapitalize="none"
          autoComplete="off"
          maxLength={20}
        />
      </Tarjeta>
      <Guardar
        hayCambios={nickCambiado || foto !== null}
        guardando={guardando}
        error={error}
        onGuardar={guardar}
      />
      <Tarjeta titulo="Seguridad">
        <Boton
          titulo="Cambiar contraseña"
          tipo="secundario"
          onPress={() => router.push('/perfil/contrasena')}
        />
      </Tarjeta>
      <Tarjeta titulo="Privacidad">
        <Boton
          titulo="Personas bloqueadas"
          tipo="secundario"
          onPress={() => router.push('/perfil/bloqueados')}
        />
        <Boton
          titulo="Política de privacidad"
          tipo="secundario"
          onPress={() => router.push('/privacidad')}
        />
        <Boton titulo="Normas de uso" tipo="secundario" onPress={() => router.push('/normas')} />
      </Tarjeta>
      <Tarjeta titulo="Eliminar la cuenta">
        <ThemedText type="small" themeColor="textSecondary">
          Se borran para siempre tu perfil, tus mensajes y tus logros.
        </ThemedText>
        <Boton
          titulo="Eliminar mi cuenta"
          tipo="peligro"
          onPress={() => router.push('/eliminar-cuenta')}
        />
      </Tarjeta>
    </Pantalla>
  );
}
