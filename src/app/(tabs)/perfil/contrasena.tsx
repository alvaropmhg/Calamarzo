import { router } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import { useState } from 'react';

import { useAviso } from '@/components/aviso';
import { Boton } from '@/components/boton';
import { Campo } from '@/components/campo';
import { MensajeError } from '@/components/mensaje-error';
import { Pantalla } from '@/components/pantalla';
import { Tarjeta } from '@/components/tarjeta';
import { pedirCaptcha } from '@/lib/captcha';
import { revisarContrasena } from '@/lib/contrasena';
import { mensajeDeError } from '@/lib/errores';
import { useSesion } from '@/lib/sesion';
import { supabase } from '@/lib/supabase';

export function generateMetadata(): Metadata {
  return { title: 'Cambiar contraseña | Última Ronda' };
}

export default function ContrasenaScreen() {
  const { sesion } = useSesion();
  const avisar = useAviso();
  const [actual, setActual] = useState('');
  const [nueva, setNueva] = useState('');
  const [repetida, setRepetida] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function intentarCambiar() {
    // Entrar otra vez comprueba la contraseña actual, sea cual sea la configuración de Supabase.
    const { error: falloActual } = await supabase.auth.signInWithPassword({
      email: sesion?.user.email ?? '',
      password: actual,
      options: { captchaToken: await pedirCaptcha() },
    });
    if (falloActual) {
      return falloActual.code === 'invalid_credentials'
        ? 'La contraseña actual no es correcta.'
        : mensajeDeError(falloActual);
    }
    const { error: fallo } = await supabase.auth.updateUser({
      password: nueva,
      current_password: actual,
    });
    return fallo ? mensajeDeError(fallo) : null;
  }

  async function guardar() {
    const problema =
      revisarContrasena(nueva) ??
      (nueva !== repetida ? 'Las dos contraseñas nuevas no coinciden.' : null);
    setError(problema);
    if (problema) {
      return;
    }
    setGuardando(true);
    const fallo = await intentarCambiar();
    setGuardando(false);
    if (fallo) {
      setError(fallo);
      return;
    }
    avisar('Contraseña cambiada');
    router.dismissTo('/perfil/ajustes');
  }

  return (
    <Pantalla estrecha>
      <Tarjeta>
        <Campo
          etiqueta="Contraseña actual"
          value={actual}
          onChangeText={setActual}
          autoCapitalize="none"
          autoComplete="current-password"
          secureTextEntry
        />
        <Campo
          etiqueta="Contraseña nueva"
          ayuda="Al menos 8 caracteres."
          value={nueva}
          onChangeText={setNueva}
          autoCapitalize="none"
          autoComplete="new-password"
          secureTextEntry
        />
        <Campo
          etiqueta="Repite la contraseña nueva"
          value={repetida}
          onChangeText={setRepetida}
          autoCapitalize="none"
          autoComplete="new-password"
          secureTextEntry
        />
      </Tarjeta>
      <MensajeError>{error}</MensajeError>
      <Boton
        titulo={guardando ? 'Guardando…' : 'Guardar contraseña'}
        cargando={guardando}
        disabled={!actual || !nueva || !repetida}
        onPress={guardar}
      />
      <Boton
        titulo="No recuerdo la actual"
        tipo="secundario"
        onPress={() => router.push('/recuperar')}
      />
    </Pantalla>
  );
}
