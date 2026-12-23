import { useState } from 'react';

import { Boton } from '@/components/boton';
import { CampoCodigo } from '@/components/campo-codigo';
import { Vacio } from '@/components/estado';
import { MensajeError } from '@/components/mensaje-error';
import { Pantalla } from '@/components/pantalla';
import { pedirCaptcha } from '@/lib/captcha';
import { mensajeDeError } from '@/lib/errores';
import { supabase } from '@/lib/supabase';

type ConfirmarEmailProps = { email: string; onVolver: () => void };

/** Último paso para crear la cuenta: escribir el código que llega por email. */
export function ConfirmarEmail({ email, onVolver }: ConfirmarEmailProps) {
  const [codigo, setCodigo] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function confirmar() {
    setError(null);
    setEnviando(true);
    // Al confirmar se abre la sesión y la navegación lleva sola a los grupos.
    const { error: fallo } = await supabase.auth.verifyOtp({
      email,
      token: codigo,
      type: 'signup',
    });
    setEnviando(false);
    if (fallo) {
      setError(mensajeDeError(fallo));
    }
  }

  return (
    <Pantalla estrecha>
      <Vacio
        icono="enviar"
        titulo="Confirma tu email"
        texto={`Escribe el código que hemos enviado a ${email}. Si ya tenías una cuenta activa con ese email, no te llegará: vuelve y entra con ella.`}
      />
      <CampoCodigo
        value={codigo}
        onChangeText={setCodigo}
        reenviar={async () =>
          supabase.auth.resend({
            type: 'signup',
            email,
            options: { captchaToken: await pedirCaptcha() },
          })
        }
        onError={setError}>
        <MensajeError>{error}</MensajeError>
        <Boton
          titulo={enviando ? 'Activando…' : 'Activar mi cuenta'}
          cargando={enviando}
          disabled={codigo.length < 6}
          onPress={confirmar}
        />
      </CampoCodigo>
      <Boton titulo="Volver" tipo="secundario" onPress={onVolver} />
    </Pantalla>
  );
}
