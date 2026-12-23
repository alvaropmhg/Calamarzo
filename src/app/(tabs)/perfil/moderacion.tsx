import type { Metadata } from 'expo-router/server';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAviso } from '@/components/aviso';
import { Boton } from '@/components/boton';
import { ConFoto } from '@/components/con-foto';
import { Confirmar } from '@/components/confirmar';
import { Cargando, Vacio } from '@/components/estado';
import { MensajeError } from '@/components/mensaje-error';
import { Pantalla } from '@/components/pantalla';
import { Tarjeta } from '@/components/tarjeta';
import { ThemedText } from '@/components/themed-text';
import { useConsulta } from '@/hooks/use-consulta';
import { useFotos } from '@/hooks/use-fotos';
import { mensajeDeError } from '@/lib/errores';
import { fechaCorta } from '@/lib/fechas';
import { quitarFotos, rutaFoto } from '@/lib/fotos';
import { MOTIVOS, pedirDenuncias, type AccionDenuncia, type Denuncia } from '@/lib/moderacion';
import { supabase } from '@/lib/supabase';

export function generateMetadata(): Metadata {
  return { title: 'Denuncias | Última Ronda' };
}

const ACCIONES: Record<AccionDenuncia, { titulo: string; texto: string; hecho: string }> = {
  descartar: {
    titulo: 'Descartar',
    texto: 'No se hace nada y la denuncia se cierra.',
    hecho: 'Denuncia descartada',
  },
  borrar_mensaje: {
    titulo: 'Borrar el mensaje',
    texto: 'El mensaje desaparece del chat para todos.',
    hecho: 'Mensaje borrado',
  },
  restablecer_perfil: {
    titulo: 'Quitar su nick y su foto',
    texto: 'Se queda sin foto y con un nick al azar. Podrá poner otros.',
    hecho: 'Nick y foto quitados',
  },
  eliminar_grupo: {
    titulo: 'Eliminar el grupo',
    texto: 'El grupo desaparece para todos, con sus juegos y su chat. No se puede deshacer.',
    hecho: 'Grupo eliminado',
  },
  suspender: {
    titulo: 'Suspender la cuenta',
    texto:
      'No podrá volver a entrar. Sale de todos sus grupos y se borran sus mensajes. No se puede deshacer desde la app.',
    hecho: 'Cuenta suspendida',
  },
};

function accionesDe({ mensaje_id, denunciado_id, grupo_id }: Denuncia) {
  const acciones: AccionDenuncia[] = ['descartar'];
  if (mensaje_id) {
    acciones.push('borrar_mensaje');
  }
  if (denunciado_id) {
    acciones.push('restablecer_perfil', 'suspender');
  } else if (grupo_id) {
    acciones.push('eliminar_grupo');
  }
  return acciones;
}

/** La foto de la persona o del grupo que se denuncia. */
const fotoDe = ({ denunciado_id: usuarioId, grupo_id: grupoId }: Denuncia) =>
  usuarioId ? rutaFoto('usuarios', usuarioId) : rutaFoto('grupos', grupoId ?? '');

export default function ModeracionScreen() {
  const avisar = useAviso();
  const { datos: denuncias, error, recargar } = useConsulta(pedirDenuncias, 'denuncias');
  const { fotos } = useFotos([...new Set(denuncias?.map(fotoDe))].sort());
  const [elegida, setElegida] = useState<{ denuncia: Denuncia; accion: AccionDenuncia } | null>(
    null
  );
  const [enviando, setEnviando] = useState(false);
  const [errorResolver, setErrorResolver] = useState<string | null>(null);

  async function intentarResolver(denuncia: Denuncia, accion: AccionDenuncia) {
    // La foto va antes: con la denuncia cerrada, ya no hay permiso para quitarla.
    if (accion !== 'descartar' && accion !== 'borrar_mensaje') {
      const falloFoto = await quitarFotos([fotoDe(denuncia)]);
      if (falloFoto) {
        return falloFoto;
      }
    }
    const { error: fallo } = await supabase.rpc('resolver_denuncia', {
      p_id: denuncia.id,
      p_accion: accion,
    });
    return fallo ? mensajeDeError(fallo) : null;
  }

  async function resolver(denuncia: Denuncia, accion: AccionDenuncia) {
    setEnviando(true);
    const fallo = await intentarResolver(denuncia, accion);
    setEnviando(false);
    setElegida(null);
    setErrorResolver(fallo);
    if (!fallo) {
      avisar(ACCIONES[accion].hecho);
    }
    recargar();
  }

  return (
    <Pantalla estrecha>
      <MensajeError>{errorResolver ?? error}</MensajeError>
      {!denuncias && !error && <Cargando />}
      {denuncias?.length === 0 && (
        <Vacio icono="listo" titulo="Todo revisado" texto="No hay denuncias pendientes." />
      )}
      {denuncias?.map((denuncia) => {
        const nombre = denuncia.denunciado ?? denuncia.grupo ?? 'Grupo eliminado';
        return (
          <Tarjeta
            key={denuncia.id}
            titulo={MOTIVOS.find((motivo) => motivo.valor === denuncia.motivo)?.titulo}>
            <View style={styles.fila}>
              <ConFoto uri={fotos[fotoDe(denuncia)]} nombre={nombre}>
                <ThemedText type="smallBold">{nombre}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {denuncia.denunciado_id
                    ? `En el grupo ${denuncia.grupo ?? 'ya eliminado'}`
                    : denuncia.descripcion || 'Grupo sin descripción'}
                </ThemedText>
              </ConFoto>
            </View>
            {denuncia.texto && <ThemedText>«{denuncia.texto}»</ThemedText>}
            <ThemedText type="small" themeColor="textSecondary">
              Denuncia de {denuncia.denunciante ?? 'una cuenta eliminada'},{' '}
              {fechaCorta(denuncia.created_at)}
            </ThemedText>
            {accionesDe(denuncia).map((accion) => (
              <Boton
                key={accion}
                titulo={ACCIONES[accion].titulo}
                tipo={accion === 'descartar' ? 'secundario' : 'peligro'}
                onPress={() => setElegida({ denuncia, accion })}
              />
            ))}
          </Tarjeta>
        );
      })}
      {elegida && (
        <Confirmar
          visible
          titulo={`¿${ACCIONES[elegida.accion].titulo}?`}
          texto={ACCIONES[elegida.accion].texto}
          accion="Sí, hacerlo"
          cargando={enviando}
          onConfirmar={() => resolver(elegida.denuncia, elegida.accion)}
          onCancelar={() => setElegida(null)}
        />
      )}
    </Pantalla>
  );
}

const styles = StyleSheet.create({ fila: { flexDirection: 'row' } });
