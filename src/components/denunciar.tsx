import { useState } from 'react';

import { useAviso } from '@/components/aviso';
import { Confirmar } from '@/components/confirmar';
import { Interruptor } from '@/components/interruptor';
import { MensajeError } from '@/components/mensaje-error';
import { Opciones } from '@/components/opciones';
import { mensajeDeError } from '@/lib/errores';
import { MOTIVOS } from '@/lib/moderacion';
import { supabase } from '@/lib/supabase';

/** Qué se denuncia: un mensaje, una persona o, sin ninguno de los dos, el grupo. */
export type Denunciado = {
  grupoId: string;
  nombre: string;
  usuarioId?: string;
  mensajeId?: number;
};

type DenunciarProps = {
  denunciado: Denunciado;
  onCerrar: () => void;
  onBloqueado?: () => void;
};

export function Denunciar({ denunciado, onCerrar, onBloqueado }: DenunciarProps) {
  const { grupoId, nombre, usuarioId, mensajeId } = denunciado;
  const titulo = mensajeId
    ? `Denunciar el mensaje de ${nombre}`
    : `Denunciar ${usuarioId ? 'a' : 'el grupo'} ${nombre}`;
  const avisar = useAviso();
  const [motivo, setMotivo] = useState('');
  const [bloquear, setBloquear] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function enviar() {
    setEnviando(true);
    const { error: fallo } = await supabase.rpc('denunciar', {
      p_grupo_id: grupoId,
      p_motivo: motivo,
      p_usuario_id: usuarioId,
      p_mensaje_id: mensajeId,
    });
    if (fallo) {
      setEnviando(false);
      setError(mensajeDeError(fallo));
      return;
    }
    const bloqueo =
      bloquear && usuarioId ? await supabase.rpc('bloquear', { p_usuario_id: usuarioId }) : null;
    avisar(
      bloqueo?.error
        ? 'Denuncia enviada, pero no se ha podido bloquear'
        : 'Denuncia enviada. Gracias'
    );
    onCerrar();
    if (bloqueo && !bloqueo.error) {
      onBloqueado?.();
    }
  }

  return (
    <Confirmar
      visible
      titulo={titulo}
      texto="La revisará quien modera Última Ronda. No le diremos quién la ha enviado."
      accion="Enviar denuncia"
      cargando={enviando}
      bloqueado={!motivo}
      onConfirmar={enviar}
      onCancelar={onCerrar}>
      <Opciones etiqueta="¿Qué pasa?" opciones={MOTIVOS} valor={motivo} onCambio={setMotivo} />
      {usuarioId && (
        <Interruptor
          etiqueta={`Bloquear también a ${nombre}`}
          ayuda="Dejarás de ver sus mensajes."
          value={bloquear}
          onValueChange={setBloquear}
        />
      )}
      <MensajeError>{error}</MensajeError>
    </Confirmar>
  );
}
