import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAviso } from '@/components/aviso';
import { Boton } from '@/components/boton';
import { ConFoto } from '@/components/con-foto';
import { Confirmar } from '@/components/confirmar';
import { Denunciar, type Denunciado } from '@/components/denunciar';
import { Etiqueta } from '@/components/etiqueta';
import { MensajeError } from '@/components/mensaje-error';
import { Tarjeta } from '@/components/tarjeta';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useConsulta } from '@/hooks/use-consulta';
import { mensajeDeError } from '@/lib/errores';
import { rutaFoto } from '@/lib/fotos';
import type { Grupo } from '@/lib/grupos';
import { useSesion } from '@/lib/sesion';
import { supabase } from '@/lib/supabase';

type JugadoresGrupoProps = {
  grupo: Grupo;
  administro: boolean;
  fotos: Record<string, string>;
  onCambio: () => void;
};

/** Los miembros del grupo. Quien administra puede echarlos y dejar que vuelvan. */
export function JugadoresGrupo({ grupo, administro, fotos, onCambio }: JugadoresGrupoProps) {
  const { sesion } = useSesion();
  const avisar = useAviso();
  const pedir = useCallback(
    () =>
      supabase
        .from('expulsados')
        .select('usuario_id, nick')
        .eq('grupo_id', grupo.id)
        .order('created_at'),
    [grupo.id]
  );
  // A quien no administra, la base de datos le devuelve una lista vacía.
  const {
    datos: expulsados,
    error: errorExpulsados,
    recargar,
  } = useConsulta(pedir, `expulsados:${grupo.id}`);
  const [elegido, setElegido] = useState<Grupo['miembros_grupo'][number] | null>(null);
  // De quién se ven las opciones.
  const [abierto, setAbierto] = useState<string | null>(null);
  const [denunciado, setDenunciado] = useState<Denunciado | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function echar(usuarioId: string, nick: string) {
    setEnviando(true);
    const { error: fallo } = await supabase.rpc('echar_del_grupo', {
      p_grupo_id: grupo.id,
      p_usuario_id: usuarioId,
    });
    setEnviando(false);
    setElegido(null);
    setError(fallo && mensajeDeError(fallo));
    if (!fallo) {
      avisar(`Has echado a ${nick}`);
    }
    recargar();
    onCambio();
  }

  async function perdonar(usuarioId: string, nick: string) {
    const { error: fallo } = await supabase
      .from('expulsados')
      .delete()
      .eq('grupo_id', grupo.id)
      .eq('usuario_id', usuarioId);
    setError(fallo && mensajeDeError(fallo));
    if (!fallo) {
      avisar(`${nick} ya puede volver con el código nuevo`);
    }
    recargar();
  }

  return (
    <>
      <Tarjeta titulo={`Jugadores (${grupo.miembros_grupo.length} de ${grupo.max_participantes})`}>
        {grupo.miembros_grupo.map((miembro) => {
          const { nick } = miembro.usuarios;
          const soyYo = miembro.usuario_id === sesion?.user.id;
          return (
            <View key={miembro.usuario_id} style={styles.miembro}>
              <View style={styles.fila}>
                <ConFoto uri={fotos[rutaFoto('usuarios', miembro.usuario_id)]} nombre={nick}>
                  <ThemedText>
                    {nick}
                    {soyYo && ' (tú)'}
                  </ThemedText>
                </ConFoto>
                {miembro.rol === 'admin' && <Etiqueta>Administra</Etiqueta>}
                {!soyYo && (
                  <Boton
                    titulo={`Opciones de ${nick}`}
                    icono="menu"
                    soloIcono
                    tipo="secundario"
                    aria-expanded={abierto === miembro.usuario_id}
                    onPress={() =>
                      setAbierto(abierto === miembro.usuario_id ? null : miembro.usuario_id)
                    }
                  />
                )}
              </View>
              {abierto === miembro.usuario_id && (
                <View style={styles.opciones}>
                  <View style={styles.opcion}>
                    <Boton
                      titulo="Denunciar"
                      aria-label={`Denunciar a ${nick}`}
                      icono="bandera"
                      tipo="secundario"
                      onPress={() =>
                        setDenunciado({
                          grupoId: grupo.id,
                          usuarioId: miembro.usuario_id,
                          nombre: nick,
                        })
                      }
                    />
                  </View>
                  {administro && (
                    <View style={styles.opcion}>
                      <Boton
                        titulo="Echar del grupo"
                        aria-label={`Echar a ${nick}`}
                        icono="cerrar"
                        tipo="peligro"
                        onPress={() => setElegido(miembro)}
                      />
                    </View>
                  )}
                </View>
              )}
            </View>
          );
        })}
      </Tarjeta>
      {administro && expulsados && expulsados.length > 0 && (
        <Tarjeta titulo="Expulsados">
          <ThemedText type="small" themeColor="textSecondary">
            No pueden volver al grupo si tú no quieres.
          </ThemedText>
          {expulsados.map(({ usuario_id: usuarioId, nick }) => (
            <View key={usuarioId} style={styles.fila}>
              <ThemedText style={styles.nick}>{nick}</ThemedText>
              <Boton
                titulo="Dejar que vuelva"
                aria-label={`Dejar que vuelva ${nick}`}
                tipo="secundario"
                onPress={() => perdonar(usuarioId, nick)}
              />
            </View>
          ))}
        </Tarjeta>
      )}
      <MensajeError>{error ?? errorExpulsados}</MensajeError>
      {denunciado && <Denunciar denunciado={denunciado} onCerrar={() => setDenunciado(null)} />}
      {elegido && (
        <Confirmar
          visible
          titulo={`¿Echar a ${elegido.usuarios.nick}?`}
          texto="Saldrá del grupo y de sus juegos, y se borrarán los equipos que eligió. No podrá volver si tú no quieres. El código cambiará, así que los enlaces que hayas enviado dejarán de valer."
          accion="Sí, echar"
          cargando={enviando}
          onConfirmar={() => echar(elegido.usuario_id, elegido.usuarios.nick)}
          onCancelar={() => setElegido(null)}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  miembro: { gap: Spacing.two },
  opciones: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  opcion: { flexGrow: 1 },
  nick: { flex: 1, minWidth: 0 },
});
