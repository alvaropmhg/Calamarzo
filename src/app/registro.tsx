import type { Metadata } from 'expo-router/server';
import { useState } from 'react';
import { Platform } from 'react-native';

import { Boton } from '@/components/boton';
import { Campo } from '@/components/campo';
import { MensajeError } from '@/components/mensaje-error';
import { Pantalla } from '@/components/pantalla';
import { ThemedText } from '@/components/themed-text';
import { mensajeDeError } from '@/lib/errores';
import { supabase } from '@/lib/supabase';

export function generateMetadata(): Metadata {
  return { title: 'Crear cuenta | Última Ronda' };
}

export default function RegistroScreen() {
  const [nick, setNick] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [emailPendiente, setEmailPendiente] = useState<string | null>(null);

  async function registrar() {
    const nickLimpio = nick.trim();
    // La base de datos aplica la misma regla.
    if (!/^[\p{L}\p{N}_.-]{3,20}$/u.test(nickLimpio)) {
      setError('El nick debe tener de 3 a 20 letras, números, puntos o guiones, sin espacios.');
      return;
    }
    if (password.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres.');
      return;
    }
    setError(null);
    setEnviando(true);
    const disponible = await supabase.rpc('nick_disponible', { p_nick: nickLimpio });
    if (disponible.error || !disponible.data) {
      setEnviando(false);
      setError(disponible.error ? mensajeDeError(disponible.error) : 'Ese nick ya está cogido.');
      return;
    }
    const { data, error: fallo } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: { nick: nickLimpio },
        emailRedirectTo: Platform.OS === 'web' ? window.location.origin : undefined,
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
    return (
      <Pantalla>
        <ThemedText type="subtitle">Confirma tu email</ThemedText>
        <ThemedText themeColor="textSecondary">
          Hemos enviado un enlace a {emailPendiente}. Ábrelo para activar tu cuenta.
        </ThemedText>
      </Pantalla>
    );
  }

  return (
    <Pantalla>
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
      <MensajeError>{error}</MensajeError>
      <Boton
        titulo={enviando ? 'Creando cuenta…' : 'Crear cuenta'}
        disabled={enviando}
        onPress={registrar}
      />
    </Pantalla>
  );
}
