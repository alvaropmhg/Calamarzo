import { router } from 'expo-router';
import { useState } from 'react';

import { useAviso } from '@/components/aviso';
import { Boton } from '@/components/boton';
import { Campo } from '@/components/campo';
import { Confirmar } from '@/components/confirmar';
import { MensajeError } from '@/components/mensaje-error';
import { Tarjeta } from '@/components/tarjeta';
import { ThemedText } from '@/components/themed-text';
import { mensajeDeError } from '@/lib/errores';
import { quitarFoto, rutaFoto } from '@/lib/fotos';
import { supabase } from '@/lib/supabase';

const PALABRA = 'ELIMINAR';

/** Elimina el grupo para todos, después de escribir una palabra para confirmarlo. */
export function EliminarGrupo({ id, nombre }: { id: string; nombre: string }) {
  const avisar = useAviso();
  const [confirmando, setConfirmando] = useState(false);
  const [escrito, setEscrito] = useState('');
  const [eliminando, setEliminando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function intentarEliminar() {
    // Primero la foto: sin el grupo, ya nadie tendría permiso para borrarla.
    const falloFoto = await quitarFoto(rutaFoto('grupos', id));
    if (falloFoto) {
      return falloFoto;
    }
    const { error: fallo } = await supabase.rpc('eliminar_grupo', { p_grupo_id: id });
    return fallo ? mensajeDeError(fallo) : null;
  }

  async function eliminar() {
    setEliminando(true);
    const fallo = await intentarEliminar();
    setEliminando(false);
    setConfirmando(false);
    setError(fallo);
    if (!fallo) {
      avisar(`Has eliminado ${nombre}`);
      router.dismissTo('/grupos');
    }
  }

  function preguntar() {
    setEscrito('');
    setError(null);
    setConfirmando(true);
  }

  return (
    <Tarjeta titulo="Eliminar el grupo">
      <ThemedText type="small" themeColor="textSecondary">
        Desaparece para todos los jugadores. Si solo quieres irte tú, usa «Salir del grupo».
      </ThemedText>
      <MensajeError>{error}</MensajeError>
      <Boton titulo="Eliminar grupo" tipo="peligro" onPress={preguntar} />
      <Confirmar
        visible={confirmando}
        titulo={`¿Eliminar ${nombre}?`}
        texto="Todos los jugadores perderán el grupo, con sus juegos, el chat y la foto. Lo jugado aquí dejará de contar en sus estadísticas, pero conservarán sus logros. No se puede deshacer."
        accion="Sí, eliminar"
        cargando={eliminando}
        bloqueado={escrito.trim().toUpperCase() !== PALABRA}
        onConfirmar={eliminar}
        onCancelar={() => setConfirmando(false)}>
        <Campo
          etiqueta={`Escribe ${PALABRA} para confirmar`}
          value={escrito}
          onChangeText={setEscrito}
          autoCapitalize="characters"
          autoCorrect={false}
          autoComplete="off"
        />
      </Confirmar>
    </Tarjeta>
  );
}
