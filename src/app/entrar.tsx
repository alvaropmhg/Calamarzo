import { router } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import { useState } from 'react';

import { Boton } from '@/components/boton';
import { Campo } from '@/components/campo';
import { MensajeError } from '@/components/mensaje-error';
import { Pantalla } from '@/components/pantalla';
import { mensajeDeError } from '@/lib/errores';
import { supabase } from '@/lib/supabase';

export function generateMetadata(): Metadata {
  return { title: 'Entrar | Última Ronda' };
}

export default function EntrarScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function entrar() {
    setError(null);
    setEnviando(true);
    // Al entrar cambia la sesión y la navegación lleva sola a los grupos.
    const { error: fallo } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setEnviando(false);
    if (fallo) {
      setError(mensajeDeError(fallo));
    }
  }

  return (
    <Pantalla estrecha>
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
      <Boton titulo="Crear cuenta" tipo="secundario" onPress={() => router.replace('/registro')} />
    </Pantalla>
  );
}
