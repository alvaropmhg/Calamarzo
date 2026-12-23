import { router } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import { useState } from 'react';

import { useAviso } from '@/components/aviso';
import { Boton } from '@/components/boton';
import { Cabezal } from '@/components/cabezal';
import { Campo } from '@/components/campo';
import { CampoCodigo } from '@/components/campo-codigo';
import { MensajeError } from '@/components/mensaje-error';
import { Pantalla } from '@/components/pantalla';
import { ThemedText } from '@/components/themed-text';
import { pedirCaptcha } from '@/lib/captcha';
import { revisarContrasena } from '@/lib/contrasena';
import { mensajeDeError } from '@/lib/errores';
import { supabase } from '@/lib/supabase';

export function generateMetadata(): Metadata {
  return { title: 'Recuperar contraseña | Última Ronda' };
}

type Paso = 'email' | 'codigo' | 'contrasena';

const cabezal = <Cabezal titulo="Recuperar contraseña" estrecho />;

export default function RecuperarScreen() {
  const avisar = useAviso();
  const [paso, setPaso] = useState<Paso>('email');
  const [email, setEmail] = useState('');
  const [codigo, setCodigo] = useState('');
  const [nueva, setNueva] = useState('');
  const [repetida, setRepetida] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const pedirCodigo = async () =>
    supabase.auth.resetPasswordForEmail(email.trim(), { captchaToken: await pedirCaptcha() });

  /** Hace la petición y devuelve si ha ido bien. */
  async function enviar(
    peticion: () => Promise<{ error: { code?: string; message: string } | null }>
  ) {
    setError(null);
    setEnviando(true);
    const { error: fallo } = await peticion();
    setEnviando(false);
    setError(fallo && mensajeDeError(fallo));
    return !fallo;
  }

  async function enviarEmail() {
    if (await enviar(pedirCodigo)) {
      setPaso('codigo');
    }
  }

  async function comprobarCodigo() {
    // El código abre la sesión, y con ella ya se puede poner otra contraseña.
    const bien = await enviar(() =>
      supabase.auth.verifyOtp({ email: email.trim(), token: codigo, type: 'recovery' })
    );
    if (bien) {
      setPaso('contrasena');
    }
  }

  async function guardar() {
    const problema =
      revisarContrasena(nueva) ?? (nueva !== repetida ? 'Las dos contraseñas no coinciden.' : null);
    if (problema) {
      setError(problema);
      return;
    }
    if (await enviar(() => supabase.auth.updateUser({ password: nueva }))) {
      avisar('Contraseña cambiada');
      router.replace('/');
    }
  }

  if (paso === 'email') {
    return (
      <Pantalla estrecha cabezal={cabezal}>
        <ThemedText themeColor="textSecondary">
          Escribe el email de tu cuenta y te enviaremos un código para poner otra contraseña.
        </ThemedText>
        <Campo
          etiqueta="Email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoComplete="email"
          inputMode="email"
        />
        <MensajeError>{error}</MensajeError>
        <Boton
          titulo={enviando ? 'Enviando…' : 'Enviar código'}
          cargando={enviando}
          disabled={!email.trim()}
          onPress={enviarEmail}
        />
      </Pantalla>
    );
  }

  if (paso === 'codigo') {
    return (
      <Pantalla estrecha cabezal={cabezal}>
        <ThemedText themeColor="textSecondary">
          Si hay una cuenta con {email.trim()}, le hemos enviado un código. Escríbelo aquí.
        </ThemedText>
        <CampoCodigo
          value={codigo}
          onChangeText={setCodigo}
          reenviar={pedirCodigo}
          onError={setError}>
          <MensajeError>{error}</MensajeError>
          <Boton
            titulo={enviando ? 'Comprobando…' : 'Continuar'}
            cargando={enviando}
            disabled={codigo.length < 6}
            onPress={comprobarCodigo}
          />
        </CampoCodigo>
        <Boton
          titulo="Usar otro email"
          tipo="secundario"
          onPress={() => {
            setCodigo('');
            setError(null);
            setPaso('email');
          }}
        />
      </Pantalla>
    );
  }

  return (
    <Pantalla estrecha cabezal={cabezal}>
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
      <MensajeError>{error}</MensajeError>
      <Boton
        titulo={enviando ? 'Guardando…' : 'Guardar contraseña'}
        cargando={enviando}
        disabled={!nueva || !repetida}
        onPress={guardar}
      />
    </Pantalla>
  );
}
