import { router } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import { useState } from 'react';

import { Boton } from '@/components/boton';
import { Cabezal } from '@/components/cabezal';
import { Campo } from '@/components/campo';
import { ConfirmarEmail } from '@/components/confirmar-email';
import { MensajeError } from '@/components/mensaje-error';
import { Pantalla } from '@/components/pantalla';
import { pedirCaptcha } from '@/lib/captcha';
import { mensajeDeError } from '@/lib/errores';
import { supabase } from '@/lib/supabase';

export function generateMetadata(): Metadata {
  return { title: 'Entrar | Última Ronda' };
}

const cabezal = <Cabezal titulo="Entrar" estrecho />;

export default function EntrarScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [sinConfirmar, setSinConfirmar] = useState(false);

  async function entrar() {
    setError(null);
    setEnviando(true);
    // Al entrar cambia la sesión y la navegación lleva sola a los grupos.
    const { error: fallo } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
      options: { captchaToken: await pedirCaptcha() },
    });
    setEnviando(false);
    if (fallo?.code === 'email_not_confirmed') {
      setSinConfirmar(true);
    } else if (fallo) {
      setError(mensajeDeError(fallo));
    }
  }

  if (sinConfirmar) {
    return <ConfirmarEmail email={email.trim()} onVolver={() => setSinConfirmar(false)} />;
  }

  return (
    <Pantalla estrecha cabezal={cabezal}>
      <Campo
        etiqueta="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        inputMode="email"
      />
      <Campo
        etiqueta="Contraseña"
        value={password}
        onChangeText={setPassword}
        autoCapitalize="none"
        autoComplete="current-password"
        secureTextEntry
        onSubmitEditing={entrar}
      />
      <MensajeError>{error}</MensajeError>
      <Boton titulo={enviando ? 'Entrando…' : 'Entrar'} cargando={enviando} onPress={entrar} />
      <Boton
        titulo="He olvidado mi contraseña"
        tipo="secundario"
        onPress={() => router.push('/recuperar')}
      />
      <Boton titulo="Crear cuenta" tipo="secundario" onPress={() => router.replace('/registro')} />
    </Pantalla>
  );
}
