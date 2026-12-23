import { router } from 'expo-router';
import type { Metadata } from 'expo-router/server';
import { useState } from 'react';

import { useAviso } from '@/components/aviso';
import { Boton } from '@/components/boton';
import { Campo } from '@/components/campo';
import { Confirmar } from '@/components/confirmar';
import { MensajeError } from '@/components/mensaje-error';
import { Pantalla } from '@/components/pantalla';
import { Tarjeta } from '@/components/tarjeta';
import { ThemedText } from '@/components/themed-text';
import { EMAIL_CONTACTO } from '@/constants/contacto';
import { eliminarCuenta } from '@/lib/cuenta';
import { useSesion } from '@/lib/sesion';

export function generateMetadata(): Metadata {
  return {
    title: 'Eliminar mi cuenta | Última Ronda',
    description: 'Cómo eliminar tu cuenta de Última Ronda y qué datos se borran.',
  };
}

const QUE_PASA = [
  'Se borran tu perfil, tu email, tu foto, tus elecciones, tus logros y todos tus mensajes.',
  'Si administras un grupo, pasa a la persona que lleve más tiempo. Si solo estás tú, se borra.',
  'Las denuncias que hayas enviado se guardan un año como mucho, sin tu nombre.',
];

/** Funciona también sin haber entrado: Google Play pide que se pueda hacer desde la web. */
export default function EliminarCuentaScreen() {
  const { sesion } = useSesion();
  const avisar = useAviso();
  const [emailEscrito, setEmailEscrito] = useState('');
  const [password, setPassword] = useState('');
  const [confirmando, setConfirmando] = useState(false);
  const [eliminando, setEliminando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const emailSesion = sesion?.user.email;
  const email = emailSesion ?? emailEscrito.trim();

  async function eliminar() {
    setEliminando(true);
    const fallo = await eliminarCuenta(email, password);
    setEliminando(false);
    setConfirmando(false);
    setError(fallo);
    if (!fallo) {
      avisar('Tu cuenta está eliminada');
      router.dismissTo('/');
    }
  }

  return (
    <Pantalla estrecha>
      <Tarjeta titulo="Eliminar tu cuenta de Última Ronda">
        {QUE_PASA.map((texto) => (
          <ThemedText key={texto}>• {texto}</ThemedText>
        ))}
        <ThemedText type="smallBold">Es inmediato y no se puede deshacer.</ThemedText>
      </Tarjeta>
      {emailSesion ? (
        <ThemedText>
          Vas a eliminar la cuenta de {emailSesion}. Escribe su contraseña para seguir.
        </ThemedText>
      ) : (
        <Campo
          etiqueta="Email"
          value={emailEscrito}
          onChangeText={setEmailEscrito}
          autoCapitalize="none"
          autoComplete="email"
          inputMode="email"
        />
      )}
      <Campo
        etiqueta="Contraseña"
        value={password}
        onChangeText={setPassword}
        autoCapitalize="none"
        autoComplete="current-password"
        secureTextEntry
      />
      <MensajeError>{error}</MensajeError>
      <Boton
        titulo="Eliminar mi cuenta"
        tipo="peligro"
        disabled={!email || !password}
        onPress={() => {
          setError(null);
          setConfirmando(true);
        }}
      />
      <Boton
        titulo="He olvidado mi contraseña"
        tipo="secundario"
        onPress={() => router.push('/recuperar')}
      />
      <ThemedText type="small" themeColor="textSecondary">
        ¿No puedes entrar? Escribe a {EMAIL_CONTACTO} desde el email de tu cuenta y la eliminaremos.
      </ThemedText>
      <Confirmar
        visible={confirmando}
        titulo="¿Eliminar tu cuenta?"
        texto={`Se borrará todo lo de ${email}: grupos, elecciones, logros y mensajes. No se puede recuperar.`}
        accion="Sí, eliminar para siempre"
        cargando={eliminando}
        onConfirmar={eliminar}
        onCancelar={() => setConfirmando(false)}
      />
    </Pantalla>
  );
}
