import { useState } from 'react';

import { useAviso } from '@/components/aviso';
import { Confirmar } from '@/components/confirmar';
import { MensajeError } from '@/components/mensaje-error';
import { mensajeDeError } from '@/lib/errores';
import { supabase } from '@/lib/supabase';

type BloquearProps = {
  usuarioId: string;
  nombre: string;
  onCerrar: () => void;
  onBloqueado: () => void;
};

export function Bloquear({ usuarioId, nombre, onCerrar, onBloqueado }: BloquearProps) {
  const avisar = useAviso();
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function bloquear() {
    setEnviando(true);
    const { error: fallo } = await supabase.rpc('bloquear', { p_usuario_id: usuarioId });
    setEnviando(false);
    if (fallo) {
      setError(mensajeDeError(fallo));
      return;
    }
    avisar(`Has bloqueado a ${nombre}`);
    onCerrar();
    onBloqueado();
  }

  return (
    <Confirmar
      visible
      titulo={`¿Bloquear a ${nombre}?`}
      texto="Dejarás de ver sus mensajes en todos tus grupos. Seguiréis en el mismo juego y no se le avisará. Puedes desbloquear en los ajustes de tu perfil."
      accion="Sí, bloquear"
      cargando={enviando}
      onConfirmar={bloquear}
      onCancelar={onCerrar}>
      <MensajeError>{error}</MensajeError>
    </Confirmar>
  );
}
