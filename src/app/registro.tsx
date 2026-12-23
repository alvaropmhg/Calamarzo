import { router } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import { useState } from 'react';

import { Boton } from '@/components/boton';
import { Cabezal } from '@/components/cabezal';
import { Campo } from '@/components/campo';
import { ConfirmarEmail } from '@/components/confirmar-email';
import { EnlacesLegales } from '@/components/enlaces-legales';
import { Interruptor } from '@/components/interruptor';
import { MensajeError } from '@/components/mensaje-error';
import { Pantalla } from '@/components/pantalla';
import { pedirCaptcha } from '@/lib/captcha';
import { revisarContrasena } from '@/lib/contrasena';
import { mensajeDeError } from '@/lib/errores';
import { revisarNick } from '@/lib/nick';
import { supabase } from '@/lib/supabase';

export function generateMetadata(): Metadata {
  return { title: 'Crear cuenta | Última Ronda' };
}

const cabezal = <Cabezal titulo="Crear cuenta" estrecho />;

export default function RegistroScreen() {
  const [nick, setNick] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [acepta, setAcepta] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [emailPendiente, setEmailPendiente] = useState<string | null>(null);

  async function registrar() {
    const nickLimpio = nick.trim();
    const problema =
      revisarNick(nickLimpio) ??
      revisarContrasena(password) ??
      (acepta ? null : 'Para crear la cuenta tienes que aceptar las normas.');
    if (problema) {
      setError(problema);
      return;
    }
    setError(null);
    setEnviando(true);
    const disponible = await supabase.rpc('nick_disponible', { p_nick: nickLimpio });
    if (disponible.error || !disponible.data) {
      setEnviando(false);
      setError(
        disponible.error ? mensajeDeError(disponible.error) : 'Ese nick no está disponible.'
      );
      return;
    }
    const { data, error: fallo } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: { nick: nickLimpio, normas: true },
        captchaToken: await pedirCaptcha(),
      },
    });
    setEnviando(false);
    if (fallo) {
      setError(mensajeDeError(fallo));
    } else if (!data.session) {
      setEmailPendiente(email.trim());
    }
  }

  if (emailPendiente) {
    return <ConfirmarEmail email={emailPendiente} onVolver={() => setEmailPendiente(null)} />;
  }

  return (
    <Pantalla estrecha cabezal={cabezal}>
      <Campo
        etiqueta="Nick"
        ayuda="Es el nombre que verán los demás jugadores."
        value={nick}
        onChangeText={setNick}
        autoCapitalize="none"
        autoComplete="username-new"
        maxLength={20}
      />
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
        ayuda="Al menos 8 caracteres."
        value={password}
        onChangeText={setPassword}
        autoCapitalize="none"
        autoComplete="new-password"
        secureTextEntry
        onSubmitEditing={registrar}
      />
      <Interruptor
        etiqueta="Tengo 14 años o más y acepto las normas"
        ayuda="También he leído la política de privacidad."
        value={acepta}
        onValueChange={setAcepta}
      />
      <EnlacesLegales alRegistrarse />
      <MensajeError>{error}</MensajeError>
      <Boton
        titulo={enviando ? 'Creando cuenta…' : 'Crear cuenta'}
        cargando={enviando}
        onPress={registrar}
      />
      <Boton titulo="Ya tengo cuenta" tipo="secundario" onPress={() => router.replace('/entrar')} />
    </Pantalla>
  );
}
