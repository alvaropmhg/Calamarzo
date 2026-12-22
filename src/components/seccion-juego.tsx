import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAviso } from '@/components/aviso';
import { Boton } from '@/components/boton';
import { CabeceraOscura } from '@/components/cabecera-oscura';
import { Camiseta } from '@/components/camiseta';
import { ConFoto } from '@/components/con-foto';
import { ElegirEquipo } from '@/components/elegir-equipo';
import { Cargando, Vacio } from '@/components/estado';
import { Etiqueta } from '@/components/etiqueta';
import { Interruptor } from '@/components/interruptor';
import { MensajeError } from '@/components/mensaje-error';
import { Pantalla } from '@/components/pantalla';
import { Tarjeta } from '@/components/tarjeta';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useConsulta } from '@/hooks/use-consulta';
import { mensajeDeError } from '@/lib/errores';
import { rutaFoto } from '@/lib/fotos';
import { pedirJuego, type Edicion, type Participante } from '@/lib/juego';
import { useSesion } from '@/lib/sesion';
import { supabase } from '@/lib/supabase';

const MARCAS: Record<string, string> = { superada: '✓', fallada: '✗', pendiente: '…' };

/** Primero quien ha ganado, luego quien sigue y después quien llegó más lejos. */
function ordenar(participantes: Participante[]) {
  const puesto = (p: Participante) =>
    p.estado === 'ganador' ? 1000 : p.estado === 'vivo' ? 999 : (p.eliminado_en ?? 0);
  return [...participantes].sort((a, b) => puesto(b) - puesto(a));
}

function textoEstado(edicion: Edicion, yo: Participante | undefined) {
  if (!yo) {
    return {
      titulo: edicion.estado === 'activa' ? 'Juego en marcha' : 'Juego terminado',
      texto: 'No juegas esta vez, porque entraste en el grupo con el juego ya empezado.',
    };
  }
  if (yo.estado === 'ganador') {
    const ganadores = edicion.participantes.filter((p) => p.estado === 'ganador').length;
    return {
      titulo: '¡Has ganado!',
      texto:
        ganadores > 1 ? 'Compartes la victoria con otros jugadores.' : 'Nadie aguantó más que tú.',
    };
  }
  if (yo.estado === 'eliminado') {
    return { titulo: 'Has quedado fuera', texto: `Caíste en la jornada ${yo.eliminado_en}.` };
  }
  return {
    titulo: 'Sigues en juego',
    texto: edicion.permite_empate
      ? 'Sigues si tu equipo gana o empata. No puedes repetir equipo.'
      : 'Sigues solo si tu equipo gana. No puedes repetir equipo.',
  };
}

function EstadoParticipante({ participante }: { participante: Participante }) {
  switch (participante.estado) {
    case 'ganador':
      return <Etiqueta tono="oro">Ha ganado</Etiqueta>;
    case 'vivo':
      return <Etiqueta tono="bien">Sigue</Etiqueta>;
    default:
      return <Etiqueta tono="mal">{`Fuera en la J${participante.eliminado_en}`}</Etiqueta>;
  }
}

type SeccionJuegoProps = {
  grupoId: string;
  administro: boolean;
  fotos: Record<string, string>;
  onEmpezado: () => void;
};

export function SeccionJuego({ grupoId, administro, fotos, onEmpezado }: SeccionJuegoProps) {
  const { sesion } = useSesion();
  const pedir = useCallback(() => pedirJuego(grupoId), [grupoId]);
  const { datos, error, recargar } = useConsulta(pedir, `juego:${grupoId}`);

  if (!datos) {
    return <Pantalla>{error ? <MensajeError>{error}</MensajeError> : <Cargando />}</Pantalla>;
  }
  const { edicion, jornada } = datos;
  const activa = edicion?.estado === 'activa';
  const empezar = !activa && administro && (
    <EmpezarJuego
      grupoId={grupoId}
      otro={edicion !== null}
      onEmpezado={() => {
        recargar();
        onEmpezado();
      }}
    />
  );

  if (!edicion) {
    return (
      <Pantalla>
        <MensajeError>{error}</MensajeError>
        {empezar || (
          <Vacio
            icono="trofeo"
            titulo="El juego no ha empezado"
            texto="Empezará cuando lo decida quien administra el grupo."
          />
        )}
      </Pantalla>
    );
  }

  const yo = edicion.participantes.find((p) => p.usuario_id === sesion?.user.id);
  const { titulo, texto } = textoEstado(edicion, yo);
  const vivos = edicion.participantes.filter((p) => p.estado === 'vivo').length;

  return (
    <Pantalla>
      <MensajeError>{error}</MensajeError>
      <CabeceraOscura>
        <ThemedText type="small" themeColor="primary" style={styles.sobre}>
          {activa
            ? `${vivos} de ${edicion.participantes.length} siguen en juego`
            : 'Último juego terminado'}
        </ThemedText>
        <ThemedText type="subtitle" role="heading" aria-level={2} themeColor="onInk">
          {titulo}
        </ThemedText>
        <ThemedText themeColor="onInkSecondary" style={styles.resumen}>
          {texto}
        </ThemedText>
      </CabeceraOscura>
      {empezar}
      {activa && yo?.estado === 'vivo' && jornada && (
        <ElegirEquipo edicionId={edicion.id} jornada={jornada} yo={yo} onElegido={recargar} />
      )}
      <Tarjeta titulo="Jugadores">
        <ThemedText type="small" themeColor="textSecondary">
          Lo que eligen los demás se ve cuando acaba el plazo de cada jornada.
        </ThemedText>
        {ordenar(edicion.participantes).map((participante) => (
          <View key={participante.id} style={styles.jugador}>
            <ConFoto
              uri={fotos[rutaFoto('usuarios', participante.usuario_id)]}
              nombre={participante.usuarios.nick}>
              <ThemedText>
                {participante.usuarios.nick}
                {participante.id === yo?.id && ' (tú)'}
              </ThemedText>
              {participante.selecciones.length > 0 && (
                <View style={styles.selecciones}>
                  {[...participante.selecciones]
                    .sort((a, b) => a.jornadas.numero - b.jornadas.numero)
                    .map((s) => (
                      <View key={s.jornada_id} style={styles.seleccion}>
                        <Camiseta equipoId={s.equipo_id} lado={20} />
                        <ThemedText type="small" themeColor="textSecondary">
                          J{s.jornadas.numero} {s.equipos.nombre_corto} {MARCAS[s.resultado]}
                        </ThemedText>
                      </View>
                    ))}
                </View>
              )}
            </ConFoto>
            <EstadoParticipante participante={participante} />
          </View>
        ))}
      </Tarjeta>
      {/* Lo exigen las condiciones de football-data.org. */}
      <ThemedText type="small" themeColor="textSecondary">
        Football data provided by the Football-Data.org API
      </ThemedText>
    </Pantalla>
  );
}

type EmpezarJuegoProps = { grupoId: string; otro: boolean; onEmpezado: () => void };

function EmpezarJuego({ grupoId, otro, onEmpezado }: EmpezarJuegoProps) {
  const avisar = useAviso();
  const [valeEmpate, setValeEmpate] = useState(false);
  const [empezando, setEmpezando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function empezar() {
    setError(null);
    setEmpezando(true);
    const { error: fallo } = await supabase.rpc('empezar_edicion', {
      p_grupo_id: grupoId,
      p_permite_empate: valeEmpate,
    });
    setEmpezando(false);
    if (fallo) {
      setError(mensajeDeError(fallo));
      return;
    }
    avisar('El juego ha empezado');
    onEmpezado();
  }

  return (
    <Tarjeta titulo={otro ? 'Empezar otro juego' : 'Empezar el juego'}>
      <ThemedText themeColor="textSecondary">
        Empieza en la próxima jornada de LaLiga. Quien entre en el grupo antes de que cierre esa
        jornada también jugará.
      </ThemedText>
      <Interruptor
        etiqueta="El empate también vale"
        ayuda={
          valeEmpate ? 'Se sigue si el equipo gana o empata.' : 'Solo se sigue si el equipo gana.'
        }
        value={valeEmpate}
        onValueChange={setValeEmpate}
      />
      <MensajeError>{error}</MensajeError>
      <Boton
        titulo={empezando ? 'Empezando…' : 'Empezar el juego'}
        cargando={empezando}
        onPress={empezar}
      />
    </Tarjeta>
  );
}

const styles = StyleSheet.create({
  sobre: { fontWeight: 600 },
  resumen: { maxWidth: 420 },
  jugador: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  selecciones: { flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.three },
  seleccion: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
});
